import { ClipboardList, FlaskConical, LayoutDashboard, Package, ShoppingCart } from 'lucide-react';

// Sidebar links, also used for the top bar title.
export const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/products', label: 'Products', icon: Package },
  { to: '/order', label: 'Place order', icon: ShoppingCart, userOnly: true },
  { to: '/orders', label: 'Orders', icon: ClipboardList },
  { to: '/demo', label: 'Demo tools', icon: FlaskConical, adminOnly: true },
];

// Exact match, so /orders is not mistaken for /order.
export function currentNav(pathname) {
  return NAV.find((item) => item.to === pathname);
}
