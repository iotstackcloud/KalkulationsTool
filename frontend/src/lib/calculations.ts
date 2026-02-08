import type { LineItem } from '@/types';

export function calcLineItem(item: {
  ek: number;
  surcharge: number;
  time_minutes: number;
  hourly_rate: number;
  quantity: number;
}) {
  const vk = item.ek * (1 + item.surcharge);
  const labor = (item.time_minutes / 60) * item.hourly_rate;
  const gp_unit = vk + labor;
  const vk_total = gp_unit * item.quantity;
  const time_total = item.time_minutes * item.quantity;
  return { vk, labor, gp_unit, vk_total, time_total };
}

export function calcEk(
  listPrice: number,
  discountPercent: number,
  additionalDiscountPercent: number = 0
) {
  const intermediate = listPrice * (1 - discountPercent / 100);
  if (additionalDiscountPercent) {
    return intermediate * (1 - additionalDiscountPercent / 100);
  }
  return intermediate;
}
