/**
 * DULCE TENTACIÓN - MÓDULO FINANCIERO Y PRECISIÓN DECIMAL
 * Tutoría: Manejo de dinero con Decimal.js (https://mikemcl.github.io/decimal.js/)
 * Evita errores de coma flotante de JS (ej. 0.1 + 0.2 === 0.30000000000000004)
 */

import Decimal from 'decimal.js';

// Configuración de precisión decimal bancaria (2 decimales con redondeo half-up)
Decimal.set({ precision: 20, rounding: Decimal.ROUND_HALF_UP });

export function calculateSaleTotals(items, discountAmount = 0, taxRate = 0) {
  let subtotal = new Decimal(0);

  const processedItems = items.map(item => {
    const qty = new Decimal(item.qty || item.quantity || 1);
    const unitPrice = new Decimal(item.price || item.unitPrice || 0);
    const itemTotal = qty.times(unitPrice);
    subtotal = subtotal.plus(itemTotal);

    return {
      productId: item.id || item.productId,
      name: item.name,
      qty: qty.toNumber(),
      unitPrice: unitPrice.toDecimalPlaces(2).toNumber(),
      total: itemTotal.toDecimalPlaces(2).toNumber()
    };
  });

  const discount = new Decimal(discountAmount || 0);
  const taxable = subtotal.minus(discount);
  const subtotalAfterDiscount = taxable.greaterThan(0) ? taxable : new Decimal(0);
  const tax = subtotalAfterDiscount.times(taxRate);
  const total = subtotalAfterDiscount.plus(tax);

  return {
    items: processedItems,
    subtotal: subtotal.toDecimalPlaces(2).toNumber(),
    discount: discount.toDecimalPlaces(2).toNumber(),
    tax: tax.toDecimalPlaces(2).toNumber(),
    total: total.toDecimalPlaces(2).toNumber()
  };
}

export function calculateChange(cashReceived, totalAmount) {
  const cash = new Decimal(cashReceived || 0);
  const total = new Decimal(totalAmount || 0);
  const change = cash.minus(total);
  return {
    change: change.greaterThanOrEqualTo(0) ? change.toDecimalPlaces(2).toNumber() : 0,
    isSufficient: cash.greaterThanOrEqualTo(total)
  };
}
