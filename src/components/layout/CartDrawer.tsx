"use client";
// The cart panel: items with quantity buttons, free-delivery progress, subtotal and the checkout button.
import { useStore } from "@/lib/store";
import { rs } from "@/lib/format";
import { url } from "@/lib/addresses";
import { Icon } from "@/components/ui/Icon";
import { ProductPicture } from "@/components/product/ProductPicture";
import { Drawer } from "./Drawer";

export function FreeDeliveryMeter({ subtotal, freeOver }: { subtotal: number; freeOver: number }) {
  if (!freeOver) return null;
  const left = Math.max(0, freeOver - subtotal);
  const pct = Math.min(100, Math.round((subtotal / freeOver) * 100));
  return (
    <div className="meter">
      <p className="meter__t"><Icon name="truck" size={18} />{left > 0 ? <>Add <b>{rs(left)}</b> more for free delivery!</> : <b>You get free delivery!</b>}</p>
      <div className="meter__bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Progress to free delivery"><i style={{ width: pct + "%" }} /></div>
    </div>
  );
}

export function CartDrawer() {
  const { boot, lines, subtotal, count, cartOpen, closeCart, setQty } = useStore();
  const free = boot.settings.delivery.freeOver;
  return (
    <Drawer id="cartpanel" open={cartOpen} onClose={closeCart} label="Shopping cart"
      title={<h2 className="drawer__title">Your cart {count > 0 && <span className="drawer__n">{count}</span>}</h2>}
      footer={lines.length ? (
        <>
          <FreeDeliveryMeter subtotal={subtotal} freeOver={free} />
          <div className="cart__sum"><span>Subtotal</span><b>{rs(subtotal)}</b></div>
          <p className="cart__note">Delivery and discounts are worked out at checkout.</p>
          <a className="btn btn--pink btn--block btn--lg" href="/checkout">Checkout <Icon name="arrowR" size={18} weight={2.6} /></a>
          <button className="linkbtn cart__cont" type="button" onClick={closeCart}>Continue shopping</button>
        </>
      ) : undefined}>
      {lines.length ? (
        <ul className="cart__list">
          {lines.map((x) => (
            <li key={x.id} className="cart__item">
              <a href={url.product(x.slug)} onClick={closeCart} tabIndex={-1} aria-hidden="true"><ProductPicture image={x.image} art={x.art} color={x.color} size={76} /></a>
              <div className="cart__info">
                <a className="cart__name" href={url.product(x.slug)} onClick={closeCart}>{x.name}</a>
                <span className="cart__each">{rs(x.price)} each</span>
                <div className="qty" role="group" aria-label={`Quantity of ${x.name}`}>
                  <button type="button" onClick={() => setQty(x.id, x.qty - 1)} aria-label="One less"><Icon name="minus" size={16} weight={2.8} /></button>
                  <span aria-live="polite">{x.qty}</span>
                  <button type="button" onClick={() => setQty(x.id, x.qty + 1)} aria-label="One more" disabled={x.qty >= Math.min(99, Math.max(x.stock, 1))}><Icon name="plus" size={16} weight={2.8} /></button>
                </div>
              </div>
              <div className="cart__right">
                <b>{rs(x.price * x.qty)}</b>
                <button className="cart__rm" type="button" onClick={() => setQty(x.id, 0)}>Remove</button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="empty empty--cart">
          <img className="mascot" src="/assets/images/mark.svg" alt="" width={120} height={120} />
          <h3>Your cart is empty</h3>
          <p>Pick some lovely toys!</p>
          <div className="actions"><a className="btn btn--pink" href="/shop" onClick={closeCart}>Shop toys</a></div>
        </div>
      )}
    </Drawer>
  );
}
