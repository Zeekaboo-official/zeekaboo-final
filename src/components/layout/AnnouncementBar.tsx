// Scrolling messages at the very top (Admin → Settings → "Top bar messages").
import { Icon } from "@/components/ui/Icon";

export function AnnouncementBar({ messages }: { messages: string[] }) {
  if (!messages.length) return null;
  const row = messages.map((m, i) => <span key={i}><Icon name="star" size={12} />{m}</span>);
  return (
    <div className="ann" role="note">
      <div className="ann__track" aria-hidden="true">{row}{row}</div>
      <span className="sr">{messages.join(". ")}</span>
    </div>
  );
}
