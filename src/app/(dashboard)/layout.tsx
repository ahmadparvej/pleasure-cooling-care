import CartProvider from "@/components/custom/CartProvider";
import Screen from "@/components/custom/Screen";
import StorefrontBottomNav from "@/components/custom/StorefrontBottomNav";

export default function Dashboard({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <CartProvider>
      <div className="pb-20">
        <Screen>{children}</Screen>
      </div>
      <StorefrontBottomNav />
    </CartProvider>
  );
}
