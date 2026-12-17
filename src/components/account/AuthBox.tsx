// The card used by Log in, Create an account, Forgot / reset password and Track order.
import type { ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";

export function AuthBox({ icon = "user", title, lead, children }: { icon?: string; title: ReactNode; lead?: ReactNode; children: ReactNode }) {
  return (
    <div className="wrap authwrap">
      <div className="panel authbox">
        <span className="authbox__ic" aria-hidden="true"><Icon name={icon} size={30} /></span>
        <h1>{title}</h1>
        {lead && <p className="authbox__lead">{lead}</p>}
        {children}
      </div>
    </div>
  );
}
