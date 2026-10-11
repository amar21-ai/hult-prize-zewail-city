import { Squiggle } from "@/components/ui/squiggle";

/** Section title with the hand-drawn underline on its last word. */
export function SectionHeading({
  children,
  as: Tag = "h2",
  className = "",
}: {
  children: string;
  as?: "h1" | "h2";
  className?: string;
}) {
  const words = children.split(" ");
  const last = words.pop();
  return (
    <Tag className={`font-extrabold text-indigo ${Tag === "h1" ? "text-[clamp(2.75rem,9vw,6.5rem)]" : "text-[clamp(2rem,6vw,4rem)]"} ${className}`}>
      {words.length > 0 && `${words.join(" ")} `}
      <Squiggle>{last}</Squiggle>
    </Tag>
  );
}
