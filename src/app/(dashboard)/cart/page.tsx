import type { Metadata } from "next";
import CartView from "@/components/custom/CartView";
import { getStorefrontServices } from "@/lib/storefront";

export const metadata: Metadata = {
  title: "Your cart",
  robots: { index: false, follow: false },
};

export default async function CartPage() {
  const services = await getStorefrontServices();
  return (
    <main className="mx-auto max-w-2xl lg:min-h-[70vh] lg:max-w-6xl lg:px-2 lg:py-6">
      <h1 className="px-3 pb-2 pt-4 text-xl font-bold text-slate-900 sm:px-6 lg:pb-4 lg:text-2xl">Your cart</h1>
      <CartView services={services} />
    </main>
  );
}
