/**
 * DULCE TENTACIÓN - BACKEND REST API (EXPRESS + PRISMA + POSTGRESQL 16)
 * Proyecto de Titulación: Mateo Alejandro Galán Salinas
 * Desplegable individualmente en Vercel (Serverless) o en servidor Node.js local.
 */

import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import Decimal from 'decimal.js';
import { randomUUID } from 'node:crypto';
import { prisma } from './lib/prisma.js';
import { getDB, saveDB, getNextReceiptNumber } from './lib/db.js';
import {
  authenticateUser,
  extractUserFromRequest,
  generateTokens,
  publicUser,
  requirePermission,
  revokeUserTokens,
  verifyRefreshToken
} from './lib/auth.js';
import { calculateSaleTotals, calculateChange } from './lib/decimal.js';

const app = express();

// -------------------------------------------------------------
// CORS CONFIGURABLE PARA FRONTEND EN VERCEL Y PRUEBAS LOCALES
// -------------------------------------------------------------
const rawOrigins = (process.env.ALLOWED_ORIGINS || '*').trim();
const allowedList = rawOrigins
  .split(',')
  .map(o => o.trim())
  .filter(Boolean);

const corsOptions = {
  origin(origin, callback) {
    if (!origin || rawOrigins === '*' || allowedList.includes('*') || allowedList.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error(`Origen no permitido por CORS: ${origin}`));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));
app.use(express.json({ limit: '1mb' }));

// Control básico de intentos fallidos de login
const loginFailures = new Map();
const MAX_LOGIN_FAILURES = 8;
const LOCKOUT_MS = 15 * 60 * 1000;

function loginKey(req, username) {
  const forwarded = req.headers['x-real-ip'] || String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.ip || 'local';
  return `${forwarded}:${String(username || '').trim().toLowerCase()}`;
}

function formatEcDateTime(date = new Date()) {
  return `${date.toLocaleDateString('es-EC')} ${date.toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' })}`;
}

function prepareSaleItems(db, items) {
  if (!Array.isArray(items) || items.length === 0 || items.length > 100) {
    throw new Error('La venta debe incluir entre 1 y 100 productos.');
  }
  const prepared = [];
  const requested = new Map();
  for (const item of items) {
    const productId = item?.productId || item?.id;
    const product = db.products.find(p => p.id === productId);
    const qty = Number(item?.qty ?? item?.quantity);
    if (!product) throw new Error(`El producto ${productId || ''} no existe en el catálogo.`);
    if (product.isActive === false) throw new Error(`El producto "${product.name}" está retirado del catálogo.`);
    if (!Number.isSafeInteger(qty) || qty <= 0) throw new Error(`La cantidad de "${product.name}" debe ser un entero mayor que cero.`);
    requested.set(product.id, (requested.get(product.id) || 0) + qty);
    prepared.push({ productId: product.id, name: product.name, qty, unitPrice: product.price });
  }
  for (const [id, qty] of requested) {
    const product = db.products.find(p => p.id === id);
    if (!Number.isSafeInteger(product.stock) || product.stock < qty) {
      throw new Error(`Stock insuficiente para "${product.name}". Disponible: ${product.stock}.`);
    }
  }
  return { prepared, requested };
}

// -------------------------------------------------------------
// 1. SALUD DEL SERVIDOR Y CONEXIÓN A POSTGRESQL
// -------------------------------------------------------------
app.get('/', async (req, res) => {
  res.json({
    status: 'online',
    service: 'Dulce Tentación Backend API',
    version: '2.0.0',
    location: 'Cuenca, Ecuador (Desde 1940)',
    endpoints: ['/api/health', '/api/auth/login', '/api/products', '/api/sales', '/api/inventory', '/api/recipes', '/api/cash']
  });
});

app.get('/api/health', async (req, res) => {
  try {
    const productsCount = await prisma.product.count();
    res.json({
      status: 'online',
      database: 'connected',
      productsCount,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    res.status(500).json({
      status: 'error',
      database: 'disconnected',
      error: err.message
    });
  }
});

// -------------------------------------------------------------
// 2. AUTENTICACIÓN JWT (ACCESS 5M + REFRESH 7D)
// -------------------------------------------------------------
app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body || {};
    if (!username || !password) {
      return res.status(400).json({ error: 'Debe ingresar usuario y contraseña.' });
    }

    const key = loginKey(req, username);
    const attempt = loginFailures.get(key);
    if (attempt && attempt.until > Date.now() && attempt.count >= MAX_LOGIN_FAILURES) {
      res.setHeader('Retry-After', String(Math.ceil((attempt.until - Date.now()) / 1000)));
      return res.status(429).json({ error: 'Demasiados intentos. Espere 15 minutos antes de volver a intentarlo.' });
    }

    const user = await authenticateUser(username, password);
    if (!user) {
      const current = attempt && attempt.until > Date.now() ? attempt : { count: 0, until: Date.now() + LOCKOUT_MS };
      current.count += 1;
      loginFailures.set(key, current);
      return res.status(401).json({ error: 'Credenciales inválidas. Verifique usuario o contraseña.' });
    }

    loginFailures.delete(key);
    const tokens = generateTokens(user);
    return res.json({
      message: `Bienvenido(a), ${user.name}`,
      user: publicUser(user),
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresInSeconds: tokens.expiresInSeconds,
      tokenType: 'Bearer'
    });
  } catch (err) {
    return res.status(500).json({ error: 'No fue posible iniciar sesión. Revise la configuración del servidor.' });
  }
});

app.post('/api/auth/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body || {};
    if (!refreshToken) {
      return res.status(400).json({ error: 'Token de refresco no proporcionado.' });
    }
    const user = await verifyRefreshToken(refreshToken);
    if (!user) {
      return res.status(401).json({ error: 'Token de refresco inválido o expirado. Inicie sesión nuevamente.' });
    }
    const tokens = generateTokens(user);
    return res.json({
      message: 'Token de acceso renovado con éxito.',
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresInSeconds: tokens.expiresInSeconds,
      user: publicUser(user)
    });
  } catch (err) {
    return res.status(500).json({ error: 'Error al renovar token: ' + err.message });
  }
});

app.get('/api/auth/me', async (req, res) => {
  const user = await extractUserFromRequest(req);
  if (!user) {
    return res.status(401).json({ error: 'No autorizado o token expirado.' });
  }
  return res.json({ user: publicUser(user) });
});

app.post('/api/auth/logout', async (req, res) => {
  const user = await extractUserFromRequest(req);
  if (user) {
    await revokeUserTokens(user.id);
  }
  return res.json({ message: 'Sesión cerrada exitosamente.' });
});

// -------------------------------------------------------------
// 3. PRODUCTOS (CATÁLOGO)
// -------------------------------------------------------------
app.get('/api/products', requirePermission('dashboard'), async (req, res) => {
  try {
    const db = await getDB();
    const products = db.products || [];
    const safeProducts = req.user.role === 'ADMIN'
      ? products
      : products.map(({ costEstimate, ...product }) => product);
    res.json(safeProducts);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/products', requirePermission('cash_expenses'), async (req, res) => {
  if (req.user.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Solo la Administradora puede modificar el catálogo.' });
  }
  try {
    let data = req.body;
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return res.status(400).json({ error: 'Los datos del producto no son válidos.' });
    }
    const name = typeof data.name === 'string' ? data.name.trim() : '';
    const category = typeof data.category === 'string' ? data.category.trim() : '';
    const price = Number(data.price);
    const costEstimate = Number(data.costEstimate ?? 0);
    const minStock = Number(data.minStock ?? 0);
    if (
      !name || !category || name.length > 120 || category.length > 80 ||
      !Number.isFinite(price) || price <= 0 || price > 100000 ||
      !Number.isFinite(costEstimate) || costEstimate < 0 ||
      !Number.isSafeInteger(minStock) || minStock < 0
    ) {
      return res.status(400).json({ error: 'Nombre, categoría, precio o stock mínimo no válidos.' });
    }

    const db = await getDB();
    const allowed = ['name', 'description', 'category', 'price', 'costEstimate', 'minStock', 'image', 'badge', 'isTray', 'trayPieces'];
    const changes = Object.fromEntries(allowed.filter(k => Object.hasOwn(data, k)).map(k => [k, data[k]]));
    Object.assign(changes, { name, category, price, costEstimate, minStock });

    if (data.id) {
      const idx = db.products.findIndex(p => p.id === data.id);
      if (idx === -1) return res.status(404).json({ error: 'Producto no encontrado.' });
      db.products[idx] = { ...db.products[idx], ...changes };
      data = db.products[idx];
    } else {
      const newId = `PROD-${String(db.products.length + 1).padStart(2, '0')}`;
      data = {
        ...changes,
        id: newId,
        stock: 0,
        isActive: true,
        isTray: Boolean(data.isTray),
        trayPieces: Number(data.trayPieces) || 0
      };
      db.products.push(data);
    }

    await saveDB(db);
    return res.json({ message: 'Producto guardado con éxito.', product: data });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.delete('/api/products', requirePermission('cash_expenses'), async (req, res) => {
  if (req.user.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Solo la propietaria puede retirar dulces del catálogo.' });
  }
  const id = req.query.id;
  if (!id || typeof id !== 'string') {
    return res.status(400).json({ error: 'Debe indicar el dulce que desea retirar.' });
  }
  try {
    const db = await getDB();
    const product = db.products.find(item => item.id === id);
    if (!product) return res.status(404).json({ error: 'Dulce no encontrado.' });
    if (product.isActive === false) return res.status(409).json({ error: 'Este dulce ya está retirado del catálogo.' });

    product.isActive = false;
    db.auditLogs.unshift({
      timestamp: new Date().toISOString(),
      user: req.user.username,
      action: 'PRODUCT_ARCHIVED',
      details: `Dulce retirado del catálogo: ${product.name} (${product.id}).`
    });
    await saveDB(db);
    return res.json({ message: 'Dulce retirado del catálogo. Sus ventas y recetas históricas se conservaron.', product });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'No fue posible retirar el dulce.' });
  }
});

app.patch('/api/products', requirePermission('cash_expenses'), async (req, res) => {
  if (req.user.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Solo la propietaria puede restaurar dulces del catálogo.' });
  }
  try {
    const { id } = req.body || {};
    const db = await getDB();
    const product = db.products.find(item => item.id === id);
    if (!product) return res.status(404).json({ error: 'Dulce no encontrado.' });
    product.isActive = true;
    db.auditLogs.unshift({
      timestamp: new Date().toISOString(),
      user: req.user.username,
      action: 'PRODUCT_RESTORED',
      details: `Dulce restaurado al catálogo: ${product.name} (${product.id}).`
    });
    await saveDB(db);
    return res.json({ message: 'Dulce restaurado en el catálogo.', product });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'No fue posible restaurar el dulce.' });
  }
});

// -------------------------------------------------------------
// 4. INVENTARIO
// -------------------------------------------------------------
app.get('/api/inventory', requirePermission('inventory'), async (req, res) => {
  try {
    const db = await getDB();
    const lowStockProducts = (db.products || []).filter(p => p.isActive !== false && p.stock <= p.minStock);
    const lowStockMaterials = (db.rawMaterials || []).filter(m => m.stock <= m.minStock);
    res.json({
      products: db.products || [],
      rawMaterials: db.rawMaterials || [],
      lowStockProducts,
      lowStockMaterials
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/inventory', requirePermission('inventory'), async (req, res) => {
  try {
    const { type, id, newStock, reason } = req.body || {};
    const stock = Number(newStock);
    if (!['product', 'rawMaterial'].includes(type) || typeof id !== 'string' || !Number.isFinite(stock) || stock < 0 || stock > 10000000) {
      return res.status(400).json({ error: 'Tipo, identificador o cantidad de inventario no válidos.' });
    }
    const db = await getDB();

    if (type === 'product') {
      if (!Number.isSafeInteger(stock)) {
        return res.status(400).json({ error: 'El stock de productos debe ser un entero.' });
      }
      const product = db.products.find(p => p.id === id);
      if (!product) return res.status(404).json({ error: 'Producto no encontrado.' });
      const oldStock = product.stock;
      product.stock = stock;
      db.auditLogs.unshift({
        timestamp: new Date().toISOString(),
        user: req.user.username,
        action: 'STOCK_ADJUST_PRODUCT',
        details: `Ajuste en ${product.name}: ${oldStock} -> ${newStock} (${reason || 'Conteo físico'})`
      });
    } else {
      const mat = db.rawMaterials.find(m => m.id === id);
      if (!mat) return res.status(404).json({ error: 'Materia prima no encontrada.' });
      const oldStock = mat.stock;
      mat.stock = stock;
      db.auditLogs.unshift({
        timestamp: new Date().toISOString(),
        user: req.user.username,
        action: 'STOCK_ADJUST_MATERIAL',
        details: `Ajuste en ${mat.name}: ${oldStock} -> ${newStock} (${reason || 'Conteo físico'})`
      });
    }

    await saveDB(db);
    return res.json({ message: 'Stock actualizado con éxito en la base de datos.' });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// -------------------------------------------------------------
// 5. RECETAS Y PRODUCCIÓN
// -------------------------------------------------------------
app.get('/api/recipes', requirePermission('recipes'), async (req, res) => {
  try {
    const db = await getDB();
    res.json(db.recipes || []);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/recipes', requirePermission('recipes'), async (req, res) => {
  try {
    const { recipeId, batches = 1, notes } = req.body || {};
    const db = await getDB();
    const recipe = db.recipes.find(r => r.id === recipeId);
    if (!recipe) return res.status(404).json({ error: 'Receta no encontrada en el sistema.' });

    const product = db.products.find(p => p.id === recipe.productId);
    if (!product) return res.status(400).json({ error: 'El producto asociado a esta receta no existe.' });
    if (product.isActive === false) {
      return res.status(409).json({ error: 'Este dulce está retirado del catálogo y no puede producirse. Restáurelo primero.' });
    }

    const numBatches = Number(batches);
    if (!Number.isSafeInteger(numBatches) || numBatches < 1 || numBatches > 100) {
      return res.status(400).json({ error: 'El número de tandas debe ser un entero entre 1 y 100.' });
    }

    for (const ing of recipe.ingredients) {
      const mat = db.rawMaterials.find(m => m.id === ing.materialId);
      const totalNeeded = ing.qty * numBatches;
      if (!mat || mat.stock < totalNeeded) {
        return res.status(400).json({
          error: `Insumo insuficiente: "${mat?.name || ing.materialName}". Se requieren ${totalNeeded} ${ing.unit}, pero solo hay ${mat?.stock || 0} ${ing.unit} en almacén.`
        });
      }
    }

    for (const ing of recipe.ingredients) {
      const mat = db.rawMaterials.find(m => m.id === ing.materialId);
      mat.stock = Math.round((mat.stock - ing.qty * numBatches) * 100) / 100;
    }

    const producedQty = recipe.yieldQty * numBatches;
    product.stock += producedQty;

    db.auditLogs.unshift({
      timestamp: new Date().toISOString(),
      user: req.user.username,
      action: 'PRODUCTION_BATCH_COMPLETED',
      details: `Elaboración de ${producedQty} unidades de "${recipe.productName}" (${numBatches} tanda(s)). ${notes ? 'Nota: ' + notes : ''}`
    });

    await saveDB(db);
    return res.json({
      message: `¡Producción registrada con éxito! Se añadieron ${producedQty} unidades al inventario de venta.`,
      product,
      updatedRawMaterials: db.rawMaterials
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// -------------------------------------------------------------
// 6. VENTAS POS Y SINCRONIZACIÓN OFFLINE
// -------------------------------------------------------------
app.get('/api/sales', requirePermission('sales_pos'), async (req, res) => {
  try {
    const db = await getDB();
    const sales = req.user.role === 'ADMIN'
      ? (db.sales || [])
      : (db.sales || []).map(({ customer, customerCI, ...sale }) => ({ ...sale, customer: 'Consumidor Final' }));
    res.json(sales);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/sales', requirePermission('sales_pos'), async (req, res) => {
  try {
    const body = req.body || {};
    const db = await getDB();
    const { prepared, requested } = prepareSaleItems(db, body.items);

    const paymentMethod = String(body.paymentMethod || 'EFECTIVO').toUpperCase();
    if (!['EFECTIVO', 'TRANSFERENCIA'].includes(paymentMethod)) throw new Error('Forma de pago no válida.');

    const calculation = calculateSaleTotals(prepared, body.discount ?? 0);
    const discount = Number(body.discount ?? 0);
    if (!Number.isFinite(discount) || discount < 0 || discount > calculation.subtotal) {
      throw new Error('El descuento debe estar entre cero y el subtotal.');
    }

    const cashReceived = paymentMethod === 'EFECTIVO'
      ? (body.cashReceived === undefined || body.cashReceived === '' ? calculation.total : Number(body.cashReceived))
      : 0;
    if (!Number.isFinite(cashReceived) || cashReceived < 0) throw new Error('El valor recibido no es válido.');
    if (paymentMethod === 'EFECTIVO' && cashReceived < calculation.total) {
      throw new Error('El efectivo recibido no cubre el total.');
    }

    const customer = typeof body.customer === 'string' ? body.customer.trim().slice(0, 120) : '';
    const customerCI = typeof body.customerCI === 'string' ? body.customerCI.trim().slice(0, 20) : '';
    const note = typeof body.note === 'string' ? body.note.trim().slice(0, 500) : '';

    for (const [id, qty] of requested) {
      db.products.find(p => p.id === id).stock -= qty;
    }

    const now = new Date();
    const sale = {
      id: `VENTA-${randomUUID()}`,
      receiptNumber: getNextReceiptNumber(db),
      date: formatEcDateTime(now),
      timestamp: now.toISOString(),
      customer: customer || 'Consumidor Final',
      customerCI: customerCI || '9999999999',
      creditor: 'LUPE MARIELA SALINAS RÍOS - DULCE TENTACIÓN',
      creditorRUC: '0102030405001',
      seller: req.user.name,
      sellerRole: req.user.roleName,
      paymentMethod,
      items: calculation.items,
      subtotal: calculation.subtotal,
      discount: calculation.discount,
      tax: calculation.tax,
      total: calculation.total,
      cashReceived,
      changeGiven: paymentMethod === 'EFECTIVO' ? calculateChange(cashReceived, calculation.total).change : 0,
      note,
      synced: true
    };

    db.sales.unshift(sale);
    db.auditLogs.unshift({
      timestamp: now.toISOString(),
      user: req.user.username,
      action: 'SALE_CREATED',
      details: `Venta ${sale.receiptNumber} por $${sale.total.toFixed(2)}`
    });

    await saveDB(db);
    return res.status(201).json({
      message: 'Venta registrada y stock descontado con éxito.',
      sale,
      updatedProducts: db.products
    });
  } catch (err) {
    return res.status(400).json({ error: err.message || 'No fue posible procesar la venta.' });
  }
});

app.post('/api/sales/sync', requirePermission('sales_pos'), async (req, res) => {
  try {
    const { offlineSales } = req.body || {};
    if (!Array.isArray(offlineSales) || offlineSales.length === 0 || offlineSales.length > 100) {
      return res.status(400).json({ error: 'Envíe entre 1 y 100 ventas pendientes.' });
    }

    const db = await getDB();
    const existingIds = new Set((db.sales || []).map(s => s.id));
    const queuedIds = new Set();
    const productsById = new Map((db.products || []).map(p => [p.id, p]));
    const reserved = new Map();
    const pending = [];

    for (const rawSale of offlineSales) {
      const sourceId = typeof rawSale?.id === 'string' ? rawSale.id.slice(0, 150) : '';
      if (!sourceId) throw new Error('Una venta pendiente no tiene identificador único.');
      if (existingIds.has(sourceId) || queuedIds.has(sourceId)) {
        queuedIds.add(sourceId);
        continue;
      }
      queuedIds.add(sourceId);
      if (!Array.isArray(rawSale.items) || rawSale.items.length === 0 || rawSale.items.length > 100) {
        throw new Error('Una venta pendiente tiene productos no válidos.');
      }

      const items = [];
      for (const item of rawSale.items) {
        const id = item?.productId || item?.id;
        const product = productsById.get(id);
        const qty = Number(item?.qty ?? item?.quantity);
        if (!product || !Number.isSafeInteger(qty) || qty <= 0) {
          throw new Error('Una venta pendiente contiene un producto o cantidad no válida.');
        }
        if (product.isActive === false) {
          throw new Error(`El producto "${product.name}" fue retirado del catálogo y no puede sincronizarse como una venta nueva.`);
        }
        reserved.set(id, (reserved.get(id) || 0) + qty);
        items.push({ productId: id, name: product.name, qty, unitPrice: product.price });
      }

      const paymentMethod = String(rawSale.paymentMethod || 'EFECTIVO').toUpperCase();
      if (!['EFECTIVO', 'TRANSFERENCIA'].includes(paymentMethod)) {
        throw new Error('Una venta pendiente tiene una forma de pago no válida.');
      }
      const discount = Number(rawSale.discount ?? 0);
      const calculation = calculateSaleTotals(items, discount);
      if (!Number.isFinite(discount) || discount < 0 || discount > calculation.subtotal) {
        throw new Error('Una venta pendiente tiene un descuento no válido.');
      }
      const cashReceived = paymentMethod === 'EFECTIVO' ? Number(rawSale.cashReceived ?? calculation.total) : 0;
      if (!Number.isFinite(cashReceived) || cashReceived < 0 || (paymentMethod === 'EFECTIVO' && cashReceived < calculation.total)) {
        throw new Error('Una venta pendiente tiene un valor recibido no válido.');
      }

      pending.push({ rawSale, sourceId, paymentMethod, calculation, cashReceived });
    }

    for (const [id, qty] of reserved) {
      const product = productsById.get(id);
      if (!Number.isSafeInteger(product.stock) || product.stock < qty) {
        throw new Error(`Stock insuficiente para sincronizar "${product.name}". Disponible: ${product.stock}.`);
      }
    }

    const usedReceipts = new Set((db.sales || []).map(s => s.receiptNumber));
    const syncedSales = [];
    for (const entry of pending) {
      const { rawSale, sourceId, paymentMethod, calculation, cashReceived } = entry;
      for (const item of calculation.items) {
        productsById.get(item.productId).stock -= item.qty;
      }

      let receiptNumber = typeof rawSale.receiptNumber === 'string' ? rawSale.receiptNumber.slice(0, 40) : '';
      if (!receiptNumber || usedReceipts.has(receiptNumber)) receiptNumber = getNextReceiptNumber(db);
      usedReceipts.add(receiptNumber);
      const now = new Date();
      const sale = {
        id: sourceId || `VENTA-OFFLINE-${randomUUID()}`,
        receiptNumber,
        date: typeof rawSale.date === 'string' ? rawSale.date.slice(0, 50) : formatEcDateTime(now),
        timestamp: now.toISOString(),
        customer: typeof rawSale.customer === 'string' ? rawSale.customer.trim().slice(0, 120) || 'Consumidor Final' : 'Consumidor Final',
        customerCI: typeof rawSale.customerCI === 'string' ? rawSale.customerCI.trim().slice(0, 20) || '9999999999' : '9999999999',
        creditor: 'LUPE MARIELA SALINAS RÍOS - DULCE TENTACIÓN',
        creditorRUC: '0102030405001',
        seller: req.user.name,
        sellerRole: req.user.roleName,
        paymentMethod,
        items: calculation.items,
        subtotal: calculation.subtotal,
        discount: calculation.discount,
        tax: calculation.tax,
        total: calculation.total,
        cashReceived,
        changeGiven: paymentMethod === 'EFECTIVO' ? calculateChange(cashReceived, calculation.total).change : 0,
        note: `${typeof rawSale.note === 'string' ? rawSale.note.trim().slice(0, 450) : ''} [Sincronizado desde terminal offline]`.trim(),
        synced: true
      };
      db.sales.unshift(sale);
      db.auditLogs.unshift({
        timestamp: now.toISOString(),
        user: req.user.username,
        action: 'OFFLINE_SALE_SYNCED',
        details: `Venta ${receiptNumber} sincronizada por $${sale.total.toFixed(2)}`
      });
      syncedSales.push(sale);
    }

    if (pending.length) await saveDB(db);
    return res.json({
      message: `Sincronización completada: ${offlineSales.length} ventas procesadas.`,
      syncedCount: offlineSales.length,
      syncedSales,
      updatedProducts: db.products
    });
  } catch (err) {
    return res.status(400).json({ error: err.message || 'No fue posible sincronizar las ventas.' });
  }
});

// -------------------------------------------------------------
// 7. CAJA CHICA E INGRESOS/EGRESOS
// -------------------------------------------------------------
app.get('/api/cash', requirePermission('cash_expenses'), async (req, res) => {
  try {
    const db = await getDB();
    const movements = db.cashMovements || [];

    let balance = new Decimal(0);
    for (const m of movements) {
      const amt = new Decimal(m.amount || 0);
      if (m.type === 'APERTURA' || m.type === 'INGRESO') {
        balance = balance.plus(amt);
      } else if (m.type === 'GASTO' || m.type === 'EGRESO' || m.type === 'RETIRO') {
        balance = balance.minus(amt);
      }
    }

    const cashSales = (db.sales || []).filter(s => s.paymentMethod === 'EFECTIVO');
    for (const s of cashSales) {
      balance = balance.plus(new Decimal(s.total || 0));
    }

    res.json({
      movements,
      currentBalance: balance.toDecimalPlaces(2).toNumber(),
      cashSalesTotal: cashSales.reduce((acc, s) => acc + (s.total || 0), 0)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/cash', requirePermission('cash_expenses'), async (req, res) => {
  try {
    const { type, category, description, amount, proofNumber } = req.body || {};
    const parsedAmount = Number(amount);
    if (!['GASTO', 'INGRESO'].includes(String(type || 'GASTO').toUpperCase()) || !Number.isFinite(parsedAmount) || parsedAmount <= 0 || parsedAmount > 1000000) {
      return res.status(400).json({ error: 'Tipo o valor del movimiento no válidos.' });
    }
    const db = await getDB();
    const newMov = {
      id: `MOV-${String((db.cashMovements?.length || 0) + 1).padStart(3, '0')}`,
      date: formatEcDateTime(new Date()),
      type: String(type || 'GASTO').toUpperCase(),
      category: category || 'General',
      description: description || 'Movimiento de caja',
      amount: parsedAmount,
      proofNumber: proofNumber || `REC-${Date.now().toString().slice(-4)}`,
      responsible: req.user.name
    };

    db.cashMovements.unshift(newMov);
    db.auditLogs.unshift({
      timestamp: new Date().toISOString(),
      user: req.user.username,
      action: 'CASH_MOVEMENT',
      details: `${newMov.type} de $${newMov.amount.toFixed(2)}: ${newMov.description}`
    });

    await saveDB(db);
    return res.status(201).json({ message: 'Movimiento de caja registrado exitosamente.', movement: newMov });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

export default app;
