import React from 'react';

const STATUS_STYLES = {
  placed: { label: 'Placed', cls: 'badge-blue' },
  confirmed: { label: 'Confirmed', cls: 'badge-amber' },
  preparing: { label: 'Preparing', cls: 'badge-amber' },
  ready_for_pickup: { label: 'Ready for Pickup', cls: 'badge-blue' },
  out_for_delivery: { label: 'Out for Delivery', cls: 'badge-amber' },
  delivered: { label: 'Delivered', cls: 'badge-green' },
  cancelled: { label: 'Cancelled', cls: 'badge-red' }
};

export default function StatusBadge({ status }) {
  const cfg = STATUS_STYLES[status] || { label: status, cls: 'badge-gray' };
  return <span className={`badge ${cfg.cls}`}>{cfg.label}</span>;
}
