import ReactMarkdown from "react-markdown";

// Raw HTML is never rendered (react-markdown escapes it by default and we
// don't enable rehype-raw). Links to other sites open safely.
export function Markdown({ children, className = "" }: { children: string; className?: string }) {
  return (
    <div dir="auto" className={`prose-hult ${className}`}>
      <ReactMarkdown
        skipHtml
        allowedElements={["p", "strong", "em", "a", "ul", "ol", "li", "h3", "h4", "blockquote", "br", "code"]}
        unwrapDisallowed
        components={{
          a: ({ href, children }) => {
            const safe = href && /^(https?:|mailto:|\/)/i.test(href) ? href : undefined;
            const external = safe?.startsWith("http");
            return (
              <a href={safe} {...(external ? { target: "_blank", rel: "noopener noreferrer nofollow" } : {})}>
                {children}
              </a>
            );
          },
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
