/**
 * DULCE TENTACIÓN - MOTOR DE BASE DE DATOS LOCAL PERSISTENTE
 * Proyecto de Titulación: Mateo Alejandro Galán Salinas
 * Instituto Tecnológico Superior Sudamericano - Cuenca, Ecuador
 */

import { prisma } from './prisma.js';

// Semilla inicial con los 11 dulces oficiales, precios de Doña Lupe y bandejas de tutor
export const initialData = {
  users: [
    {
      id: 'USER-01',
      username: 'admin',
      password: 'admin123',
      name: 'Lupe Mariela Salinas Ríos',
      ci: '0102030405',
      role: 'ADMIN',
      roleName: 'Administradora / Maestra Artesana',
      tokenVersion: 1,
      permissions: { dashboard: true, sales_pos: true, inventory: true, recipes: true, cash_expenses: true }
    },
    {
      id: 'USER-02',
      username: 'empleado',
      password: 'ventas123',
      name: 'Rosa Elena Salinas',
      ci: '0109876543',
      role: 'EMPLEADO',
      roleName: 'Atención al Cliente y Ventas POS',
      tokenVersion: 1,
      permissions: { dashboard: true, sales_pos: true, inventory: false, recipes: false, cash_expenses: false }
    },
    {
      id: 'USER-03',
      username: 'bodega',
      password: 'bodega123',
      name: 'Carlos Guamán',
      ci: '0105678912',
      role: 'BODEGA',
      roleName: 'Control de Insumos y Producción',
      tokenVersion: 1,
      permissions: { dashboard: true, sales_pos: false, inventory: true, recipes: true, cash_expenses: false }
    }
  ],
  products: [
    {
      id: 'BAN-01',
      name: 'Bandeja Surtida Pequeña (22 Dulces)',
      description: 'Presentación tradicional con 22 dulces surtidos: quesadillas, roscas, arepas, huevitos, quesitos, frutitas y cocadas.',
      category: 'Bandejas Surtidas',
      price: 5.00,
      costEstimate: 2.10,
      stock: 25,
      minStock: 10,
      recipeId: 'REC-BAN-01',
      image: '/assets/img/sweets/bandeja_22.webp',
      badge: 'Estrella ($5.00)',
      isTray: true,
      trayPieces: 22
    },
    {
      id: 'BAN-02',
      name: 'Bandeja Surtida Grande (44 Dulces)',
      description: 'Presentación familiar y festiva con 44 dulces variados artesanales, con blonda especial y lazo decorativo para eventos.',
      category: 'Bandejas Surtidas',
      price: 10.00,
      costEstimate: 4.20,
      stock: 15,
      minStock: 6,
      recipeId: 'REC-BAN-02',
      image: '/assets/img/sweets/bandeja_44.webp',
      badge: 'Familiar ($10.00)',
      isTray: true,
      trayPieces: 44
    },
    {
      id: 'PROD-01',
      name: 'Arepas',
      description: 'Galleta tradicional cuencana elaborada con maíz criollo, manteca y toque aromático de anís horneada dorada.',
      category: 'Horneados',
      price: 0.15,
      costEstimate: 0.06,
      stock: 55,
      minStock: 25,
      recipeId: 'REC-01',
      image: '/assets/img/sweets/arepas.webp',
      badge: '$0.15 c/u'
    },
    {
      id: 'PROD-02',
      name: 'Pan de viento de huevo',
      description: 'Bocadillo inflado y crujiente, bañado en dulce glaseado blanco con lluvia de grageas multicolores de Corpus Christi.',
      category: 'Roscas y Viento',
      price: 0.50,
      costEstimate: 0.22,
      stock: 35,
      minStock: 15,
      recipeId: 'REC-02',
      image: '/assets/img/sweets/pan_de_viento.webp',
      badge: '$0.50 c/u'
    },
    {
      id: 'PROD-03',
      name: 'Roscas',
      description: 'Roscas tradicionales de yema tostadas y crocantes al horno con receta colonial cuencana.',
      category: 'Roscas y Viento',
      price: 0.35,
      costEstimate: 0.15,
      stock: 40,
      minStock: 20,
      recipeId: 'REC-03',
      image: '/assets/img/sweets/roscas.webp',
      badge: '$0.35 c/u'
    },
    {
      id: 'PROD-04',
      name: 'Huevitos',
      description: 'Dulces tradicionales en forma de huevo glaseados con azúcar blanca y cubiertos de menudas grageas.',
      category: 'Confitados',
      price: 0.15,
      costEstimate: 0.06,
      stock: 60,
      minStock: 25,
      recipeId: 'REC-04',
      image: '/assets/img/sweets/huevitos.webp',
      badge: '$0.15 c/u'
    },
    {
      id: 'PROD-05',
      name: 'Quesitos',
      description: 'Dos delicadas hostias circulares unidas por un generoso y suave relleno de manjar artesanal de paila.',
      category: 'Confitados',
      price: 0.25,
      costEstimate: 0.10,
      stock: 45,
      minStock: 20,
      recipeId: 'REC-05',
      image: '/assets/img/sweets/quesitos.webp',
      badge: '$0.25 c/u'
    },
    {
      id: 'PROD-06',
      name: 'Cocada de coco',
      description: 'Bolitas tostadas y caramelizadas de coco fresco rallado cocidas a punto exacto en miel espesa de panela pura.',
      category: 'Cocadas',
      price: 0.50,
      costEstimate: 0.24,
      stock: 30,
      minStock: 12,
      recipeId: 'REC-06',
      image: '/assets/img/sweets/cocada_coco.webp',
      badge: '$0.50 c/u'
    },
    {
      id: 'PROD-07',
      name: 'Cocada de leche',
      description: 'Cocada blanca artesanal suave y cremosa, preparada con leche entera de campo, coco y azúcar refinada.',
      category: 'Cocadas',
      price: 0.50,
      costEstimate: 0.24,
      stock: 32,
      minStock: 12,
      recipeId: 'REC-07',
      image: '/assets/img/sweets/cocada_leche_real.webp',
      badge: '$0.50 c/u'
    },
    {
      id: 'PROD-08',
      name: 'Quesadillas',
      description: 'Fina masa doblada en forma de estrella rellena de abundante queso fresco batido con azúcar y horneado esponjoso.',
      category: 'Horneados',
      price: 1.00,
      costEstimate: 0.45,
      stock: 28,
      minStock: 10,
      recipeId: 'REC-08',
      image: '/assets/img/sweets/quesadillas.webp',
      badge: '$1.00 c/u'
    },
    {
      id: 'PROD-09',
      name: 'Frutitas',
      description: 'Divertidas bolitas tradicionales de almidón y dulce moldeadas en colores frutales y bañadas en azúcar cristal.',
      category: 'Confitados',
      price: 0.15,
      costEstimate: 0.05,
      stock: 65,
      minStock: 30,
      recipeId: 'REC-09',
      image: '/assets/img/sweets/frutitas.webp',
      badge: '$0.15 c/u'
    },
    {
      id: 'PROD-10',
      name: 'Suspiros',
      description: 'Delicados y crujientes merengues batidos artesanalmente a punto de nieve con aroma a vainilla y tono rosado cuencano.',
      category: 'Confitados',
      price: 0.10,
      costEstimate: 0.04,
      stock: 70,
      minStock: 30,
      recipeId: 'REC-10',
      image: '/assets/img/sweets/suspiros.webp',
      badge: '$0.10 c/u'
    },
    {
      id: 'PROD-11',
      name: 'Guayaba',
      description: 'Tradicional pasta de guayaba criolla cocida lentamente hasta espesar y cortada en porciones dulces con toque enconfitado.',
      category: 'Confitados',
      price: 0.50,
      costEstimate: 0.20,
      stock: 25,
      minStock: 10,
      recipeId: 'REC-11',
      image: '/assets/img/sweets/guayaba_real.webp',
      badge: '$0.50 c/u'
    }
  ],
  rawMaterials: [
    { id: 'RM-01', name: 'Harina de Trigo Especial', category: 'Secos', unit: 'kg', stock: 25.0, minStock: 10.0, costUnit: 0.85 },
    { id: 'RM-02', name: 'Azúcar Blanca Refinada', category: 'Secos', unit: 'kg', stock: 20.0, minStock: 8.0, costUnit: 0.90 },
    { id: 'RM-03', name: 'Panela Pura en Bloque', category: 'Secos', unit: 'kg', stock: 15.0, minStock: 5.0, costUnit: 1.10 },
    { id: 'RM-04', name: 'Harina de Maíz Criollo', category: 'Secos', unit: 'kg', stock: 18.0, minStock: 6.0, costUnit: 0.95 },
    { id: 'RM-05', name: 'Manteca Tradicional de Cerdo', category: 'Grasas', unit: 'kg', stock: 8.0, minStock: 4.0, costUnit: 1.80 },
    { id: 'RM-06', name: 'Huevos Criollos de Granja', category: 'Frescos', unit: 'unid', stock: 120, minStock: 40, costUnit: 0.15 },
    { id: 'RM-07', name: 'Queso de Mesa Fresco (Quesadillas)', category: 'Lácteos', unit: 'kg', stock: 6.5, minStock: 3.0, costUnit: 3.20 },
    { id: 'RM-08', name: 'Coco Rallado Deshidratado', category: 'Frutos', unit: 'kg', stock: 10, minStock: 5, costUnit: 2.50 },
    { id: 'RM-09', name: 'Leche Entera de Campo', category: 'Lácteos', unit: 'litros', stock: 12, minStock: 4, costUnit: 0.95 },
    { id: 'RM-10', name: 'Pulpa de Guayaba Natural', category: 'Frutas', unit: 'kg', stock: 8, minStock: 3, costUnit: 1.60 },
    { id: 'RM-11', name: 'Manjar de Leche de Paila', category: 'Rellenos', unit: 'kg', stock: 10, minStock: 4, costUnit: 3.00 },
    { id: 'RM-12', name: 'Hostias / Obleas Circulares (Quesitos)', category: 'Empaques', unit: 'paquetes', stock: 40, minStock: 15, costUnit: 0.80 },
    { id: 'RM-13', name: 'Grageas Multicolores de Azúcar', category: 'Confitados', unit: 'lb', stock: 4.0, minStock: 1.5, costUnit: 2.20 },
    { id: 'RM-14', name: 'Bandejas y Blondas Pequeñas (22 dulces)', category: 'Empaques', unit: 'unid', stock: 75, minStock: 25, costUnit: 0.25 },
    { id: 'RM-15', name: 'Bandejas y Blondas Grandes (44 dulces)', category: 'Empaques', unit: 'unid', stock: 50, minStock: 15, costUnit: 0.40 },
    { id: 'RM-16', name: 'Fundas Celofán con Sello Dulce Tentación', category: 'Empaques', unit: 'unid', stock: 260, minStock: 80, costUnit: 0.04 }
  ],
  recipes: [
    {
      id: 'REC-BAN-01',
      productId: 'BAN-01',
      name: 'Ensamble de Bandeja Surtida Pequeña (22 Dulces)',
      productName: 'Bandeja Surtida Pequeña (22 Dulces)',
      yieldQty: 1,
      prepTime: '10 min',
      cookingMethod: 'Selección y sellado en celofán',
      ingredients: [
        { materialId: 'RM-14', materialName: 'Bandeja y Blonda Pequeña', qty: 1, unit: 'unid' },
        { materialId: 'RM-16', materialName: 'Funda Celofán con Sello', qty: 1, unit: 'unid' }
      ]
    },
    {
      id: 'REC-BAN-02',
      productId: 'BAN-02',
      name: 'Ensamble de Bandeja Surtida Grande (44 Dulces)',
      productName: 'Bandeja Surtida Grande (44 Dulces)',
      yieldQty: 1,
      prepTime: '15 min',
      cookingMethod: 'Selección premium, blonda doble y lazo festivo',
      ingredients: [
        { materialId: 'RM-15', materialName: 'Bandeja y Blonda Grande', qty: 1, unit: 'unid' },
        { materialId: 'RM-16', materialName: 'Funda Celofán con Sello', qty: 1, unit: 'unid' }
      ]
    },
    {
      id: 'REC-08',
      productId: 'PROD-08',
      name: 'Receta Tradicional de Quesadillas de Corpus',
      productName: 'Quesadillas',
      yieldQty: 24,
      prepTime: '60 min',
      cookingMethod: 'Horneado a 180°C por 20 minutos',
      ingredients: [
        { materialId: 'RM-01', materialName: 'Harina de Trigo Especial', qty: 1.0, unit: 'kg' },
        { materialId: 'RM-07', materialName: 'Queso de Mesa Fresco', qty: 0.8, unit: 'kg' },
        { materialId: 'RM-06', materialName: 'Huevos Criollos', qty: 8, unit: 'unid' },
        { materialId: 'RM-02', materialName: 'Azúcar Blanca Refinada', qty: 0.4, unit: 'kg' }
      ]
    },
    {
      id: 'REC-02',
      productId: 'PROD-02',
      name: 'Pan de Viento Glaseado con Grageas',
      productName: 'Pan de viento de huevo',
      yieldQty: 30,
      prepTime: '45 min',
      cookingMethod: 'Fritura en manteca limpia y glaseado al hilo',
      ingredients: [
        { materialId: 'RM-01', materialName: 'Harina de Trigo Especial', qty: 0.8, unit: 'kg' },
        { materialId: 'RM-06', materialName: 'Huevos Criollos', qty: 6, unit: 'unid' },
        { materialId: 'RM-02', materialName: 'Azúcar para Glaseado', qty: 0.5, unit: 'kg' },
        { materialId: 'RM-13', materialName: 'Grageas Multicolores', qty: 0.1, unit: 'lb' }
      ]
    },
    {
      id: 'REC-01',
      productId: 'PROD-01',
      name: 'Arepas Cuencanas de Maíz y Anís',
      productName: 'Arepas',
      yieldQty: 40,
      prepTime: '40 min',
      cookingMethod: 'Horneado tradicional hasta dorar parejo',
      ingredients: [
        { materialId: 'RM-04', materialName: 'Harina de Maíz Criollo', qty: 1.0, unit: 'kg' },
        { materialId: 'RM-05', materialName: 'Manteca Tradicional', qty: 0.3, unit: 'kg' },
        { materialId: 'RM-02', materialName: 'Azúcar Blanca', qty: 0.3, unit: 'kg' }
      ]
    },
    {
      id: 'REC-05',
      productId: 'PROD-05',
      name: 'Quesitos con Manjar de Paila',
      productName: 'Quesitos',
      yieldQty: 50,
      prepTime: '30 min',
      cookingMethod: 'Armado en frío con sellado lateral de azúcar',
      ingredients: [
        { materialId: 'RM-12', materialName: 'Hostias / Obleas Circulares', qty: 1, unit: 'paquetes' },
        { materialId: 'RM-11', materialName: 'Manjar de Leche de Paila', qty: 0.8, unit: 'kg' }
      ]
    }
  ],
  sales: [
    {
      id: 'VENTA-001',
      receiptNumber: 'DT-2026-0001',
      date: '2026-11-14 10:15',
      customer: 'David Correa',
      customerCI: '0150858116',
      creditor: 'LUPE MARIELA SALINAS RÍOS - DULCE TENTACIÓN',
      creditorRUC: '0102030405001',
      paymentMethod: 'TRANSFERENCIA',
      seller: 'Rosa Elena Salinas',
      subtotal: 10.00,
      discount: 0.00,
      total: 10.00,
      items: [
        { productId: 'BAN-01', name: 'Bandeja Surtida Pequeña (22 Dulces)', qty: 2, unitPrice: 5.00, total: 10.00 }
      ],
      note: 'Cancelado en su totalidad mediante Transferencia Bancaria.',
      synced: true
    }
  ],
  cashMovements: [
    {
      id: 'MOV-001',
      date: '2026-11-16 08:00',
      type: 'APERTURA',
      category: 'Caja Inicial',
      description: 'Fondo de cambio para inicio de jornada',
      amount: 50.00,
      proofNumber: 'APE-001',
      responsible: 'Lupe Mariela Salinas Ríos'
    }
  ],
  auditLogs: [
    {
      timestamp: '2026-11-16 08:00:00',
      user: 'admin',
      action: 'SYSTEM_STARTUP',
      details: 'Inicio del sistema Dulce Tentación versión Astro 2.0'
    }
  ]
};

const snapshots = new WeakMap();
const number = value => Number(value ?? 0);
const clone = value => structuredClone(value);
const dateValue = value => {
  const date = value ? new Date(value) : new Date();
  return Number.isNaN(date.getTime()) ? new Date() : date;
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export async function getDB() {
  const [users, products, rawMaterials, recipes, sales, cashMovements, auditLogs] = await Promise.all([
    prisma.user.findMany(),
    prisma.product.findMany({ orderBy: { id: 'asc' } }),
    prisma.rawMaterial.findMany({ orderBy: { id: 'asc' } }),
    prisma.recipe.findMany({ include: { ingredients: { include: { rawMaterial: true } }, product: true } }),
    prisma.sale.findMany({ include: { items: { orderBy: { id: 'asc' } } }, orderBy: { saleTimestamp: 'desc' } }),
    prisma.cashMovement.findMany({ orderBy: { movementDate: 'desc' } }),
    prisma.auditLog.findMany({ orderBy: { logTimestamp: 'desc' } })
  ]);
  const db = {
    users: users.map(u => ({
      id: u.id,
      username: u.username,
      passwordHash: u.passwordHash,
      name: u.name,
      ci: u.ci,
      role: u.role,
      roleName: u.roleName,
      permissions: u.permissions || {},
      isActive: u.isActive !== false,
      tokenVersion: u.tokenVersion
    })),
    products: products.map(p => ({
      id: p.id,
      name: p.name,
      description: p.description,
      category: p.category,
      price: number(p.price),
      costEstimate: number(p.costEstimate),
      stock: p.stock,
      minStock: p.minStock,
      badge: p.badge,
      image: p.image,
      isActive: p.isActive !== false,
      isTray: Boolean(p.isTray),
      trayPieces: p.trayPieces || 0,
      recipeId: p.recipeId || recipes.find(r => r.productId === p.id)?.id || null
    })),
    rawMaterials: rawMaterials.map(m => ({
      id: m.id,
      name: m.name,
      category: m.category,
      unit: m.unit,
      stock: number(m.stock),
      minStock: number(m.minStock),
      costUnit: number(m.costUnit)
    })),
    recipes: recipes.map(r => ({
      id: r.id,
      productId: r.productId,
      name: r.name,
      productName: r.product?.name || '',
      yieldQty: number(r.yieldQty),
      prepTime: r.prepTime,
      cookingMethod: r.cookingMethod,
      ingredients: r.ingredients.map(i => ({
        materialId: i.materialId,
        materialName: i.rawMaterial?.name || '',
        qty: number(i.qty),
        unit: i.unit || i.rawMaterial?.unit || 'unid'
      }))
    })),
    sales: sales.map(s => ({
      id: s.id,
      receiptNumber: s.receiptNumber,
      date: s.saleDateDisplay || s.saleTimestamp.toISOString(),
      timestamp: s.saleTimestamp.toISOString(),
      customer: s.customer,
      customerCI: s.customerCI,
      creditor: s.creditor,
      creditorRUC: s.creditorRUC,
      paymentMethod: s.paymentMethod,
      seller: s.seller,
      sellerRole: s.sellerRole,
      subtotal: number(s.subtotal),
      discount: number(s.discount),
      tax: number(s.tax),
      total: number(s.total),
      cashReceived: number(s.cashReceived),
      changeGiven: number(s.changeGiven),
      note: s.note || '',
      synced: s.synced,
      items: s.items.map(i => ({
        productId: i.productId,
        name: i.productName,
        qty: number(i.qty),
        unitPrice: number(i.unitPrice),
        total: number(i.total)
      }))
    })),
    cashMovements: cashMovements.map(m => ({
      id: m.id,
      date: `${m.movementDate.toLocaleDateString('es-EC')} ${m.movementDate.toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' })}`,
      timestamp: m.movementDate.toISOString(),
      type: m.type,
      category: m.category,
      description: m.description || '',
      amount: number(m.amount),
      proofNumber: m.proofNumber || '',
      responsible: m.responsible || ''
    })),
    auditLogs: auditLogs.map(log => ({
      id: log.id,
      timestamp: log.logTimestamp.toISOString(),
      user: log.username || '',
      action: log.action,
      details: log.details || ''
    }))
  };
  snapshots.set(db, clone(db));
  return db;
}

// Write only changed/new rows. Every API mutation is committed as one database transaction.
export async function saveDB(db) {
  const before = snapshots.get(db) || Object.fromEntries(Object.keys(db).map(key => [key, []]));
  const rowKey = row => row.id ?? `${row.timestamp || ''}|${row.action || ''}|${row.user || ''}`;
  const changed = key => (db[key] || []).filter(row => !same(row, (before[key] || []).find(old => rowKey(old) === rowKey(row))));
  const materialsById = new Map((db.rawMaterials || []).map(m => [m.id, m]));

  await prisma.$transaction(async tx => {
    for (const u of changed('users')) {
      await tx.user.upsert({
        where: { id: u.id },
        create: {
          id: u.id,
          username: u.username,
          passwordHash: u.passwordHash || '',
          name: u.name,
          ci: u.ci || '9999999999',
          role: u.role,
          roleName: u.roleName,
          permissions: u.permissions || {},
          isActive: u.isActive !== false,
          tokenVersion: u.tokenVersion || 1
        },
        update: {
          username: u.username,
          passwordHash: u.passwordHash || '',
          name: u.name,
          ci: u.ci || '9999999999',
          role: u.role,
          roleName: u.roleName,
          permissions: u.permissions || {},
          isActive: u.isActive !== false,
          tokenVersion: u.tokenVersion || 1
        }
      });
    }

    for (const p of changed('products')) {
      await tx.product.upsert({
        where: { id: p.id },
        create: {
          id: p.id,
          name: p.name,
          description: p.description,
          category: p.category,
          price: p.price,
          costEstimate: p.costEstimate || 0,
          stock: p.stock || 0,
          minStock: p.minStock || 0,
          recipeId: p.recipeId || null,
          badge: p.badge,
          image: p.image,
          isActive: p.isActive !== false,
          isTray: Boolean(p.isTray),
          trayPieces: p.trayPieces || 0
        },
        update: {
          name: p.name,
          description: p.description,
          category: p.category,
          price: p.price,
          costEstimate: p.costEstimate || 0,
          stock: p.stock || 0,
          minStock: p.minStock || 0,
          recipeId: p.recipeId || null,
          badge: p.badge,
          image: p.image,
          isActive: p.isActive !== false,
          isTray: Boolean(p.isTray),
          trayPieces: p.trayPieces || 0
        }
      });
    }

    for (const m of changed('rawMaterials')) {
      await tx.rawMaterial.upsert({
        where: { id: m.id },
        create: {
          id: m.id,
          name: m.name,
          category: m.category,
          unit: m.unit,
          stock: m.stock,
          minStock: m.minStock,
          costUnit: m.costUnit
        },
        update: {
          name: m.name,
          category: m.category,
          unit: m.unit,
          stock: m.stock,
          minStock: m.minStock,
          costUnit: m.costUnit
        }
      });
    }

    for (const r of changed('recipes')) {
      await tx.recipe.upsert({
        where: { id: r.id },
        create: {
          id: r.id,
          name: r.name,
          productId: r.productId,
          yieldQty: r.yieldQty,
          prepTime: r.prepTime,
          cookingMethod: r.cookingMethod
        },
        update: {
          name: r.name,
          productId: r.productId,
          yieldQty: r.yieldQty,
          prepTime: r.prepTime,
          cookingMethod: r.cookingMethod
        }
      });
      await tx.recipeIngredient.deleteMany({ where: { recipeId: r.id } });
      if (r.ingredients?.length) {
        await tx.recipeIngredient.createMany({
          data: r.ingredients.map(i => ({
            recipeId: r.id,
            materialId: i.materialId,
            qty: i.qty,
            unit: i.unit || materialsById.get(i.materialId)?.unit || 'unid'
          }))
        });
      }
    }

    const dbUsers = db.users || [];
    for (const s of changed('sales')) {
      const sellerUser = dbUsers.find(u => u.name === s.seller) || dbUsers[0];
      const saleData = {
        receiptNumber: s.receiptNumber,
        saleTimestamp: dateValue(s.timestamp || s.date),
        saleDateDisplay: s.date || null,
        customer: s.customer || 'Consumidor Final',
        customerCI: s.customerCI || '9999999999',
        creditor: s.creditor || 'LUPE MARIELA SALINAS RÍOS - DULCE TENTACIÓN',
        creditorRUC: s.creditorRUC || '0102030405001',
        paymentMethod: s.paymentMethod || 'EFECTIVO',
        subtotal: s.subtotal,
        discount: s.discount || 0,
        tax: s.tax || 0,
        total: s.total,
        cashReceived: s.cashReceived ?? 0,
        changeGiven: s.changeGiven ?? 0,
        sellerId: sellerUser?.id || null,
        seller: s.seller || sellerUser?.name || 'Sistema',
        sellerRole: s.sellerRole || sellerUser?.roleName || null,
        note: s.note || null,
        synced: s.synced !== false
      };
      await tx.sale.upsert({
        where: { id: s.id },
        create: {
          id: s.id,
          ...saleData,
          items: {
            create: (s.items || []).map(i => ({
              productId: i.productId,
              productName: i.name || '',
              qty: i.qty,
              unitPrice: i.unitPrice,
              total: i.total ?? i.qty * i.unitPrice
            }))
          }
        },
        update: saleData
      });
      await tx.saleItem.deleteMany({ where: { saleId: s.id } });
      if (s.items?.length) {
        await tx.saleItem.createMany({
          data: s.items.map(i => ({
            saleId: s.id,
            productId: i.productId,
            productName: i.name || '',
            qty: i.qty,
            unitPrice: i.unitPrice,
            total: i.total ?? i.qty * i.unitPrice
          }))
        });
      }
    }

    for (const m of changed('cashMovements')) {
      await tx.cashMovement.upsert({
        where: { id: m.id },
        create: {
          id: m.id,
          movementDate: dateValue(m.timestamp || m.date),
          type: m.type,
          category: m.category,
          description: m.description,
          amount: m.amount,
          proofNumber: m.proofNumber,
          responsible: m.responsible || null
        },
        update: {
          movementDate: dateValue(m.timestamp || m.date),
          type: m.type,
          category: m.category,
          description: m.description,
          amount: m.amount,
          proofNumber: m.proofNumber,
          responsible: m.responsible || null
        }
      });
    }

    for (const log of changed('auditLogs')) {
      if (Number.isInteger(log.id)) {
        await tx.auditLog.update({
          where: { id: log.id },
          data: {
            logTimestamp: dateValue(log.timestamp),
            username: log.user || null,
            action: log.action,
            details: log.details || null
          }
        });
      } else {
        const created = await tx.auditLog.create({
          data: {
            logTimestamp: dateValue(log.timestamp),
            username: log.user || null,
            action: log.action,
            details: log.details || null
          }
        });
        log.id = created.id;
      }
    }
  });
  snapshots.set(db, clone(db));
}

// Generador correlativo de comprobantes tipo DT-2026-XXXX
export function getNextReceiptNumber(db) {
  const year = new Date().getFullYear();
  const prefix = `DT-${year}-`;
  const highest = (db.sales || []).reduce((max, sale) => {
    if (typeof sale.receiptNumber !== 'string' || !sale.receiptNumber.startsWith(prefix)) return max;
    const number = Number(sale.receiptNumber.slice(prefix.length));
    return Number.isSafeInteger(number) ? Math.max(max, number) : max;
  }, 0);
  return `${prefix}${String(highest + 1).padStart(4, '0')}`;
}
