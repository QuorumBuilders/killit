type BrandWordmarkProps = {
  className?: string;
};

/**
 * Official K!LL!T wordmark geometry rendered with semantic theme tokens
 * so light and dark modes switch instantaneously with no asset flash.
 */
export function BrandWordmark({ className = "h-6 w-auto" }: BrandWordmarkProps) {
  return (
    <svg
      viewBox="0 0 543.98 145.21"
      className={className}
      role="img"
      aria-label="K!LL!T"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        fill="var(--text)"
        d="M121.97,142.77h-43.55l-28.22-54.59-11.43,6.84v47.75H0V0h38.77v62.01c1.63-3.12,3.5-6.25,5.62-9.38,2.12-3.12,4.18-6.09,6.2-8.89L80.57,0h42.19l-45.02,63.96,44.24,78.81Z"
      />
      <path
        fill="var(--primary)"
        d="M159.19,92.38h-32.23L121.98,0h42.19l-4.98,92.38ZM122.37,126.56c0-6.9,2.03-11.75,6.1-14.55,4.07-2.8,8.9-4.2,14.5-4.2s10.29,1.4,14.26,4.2c3.97,2.8,5.96,7.65,5.96,14.55s-1.99,11.33-5.96,14.26c-3.97,2.93-8.72,4.39-14.26,4.39s-10.43-1.46-14.5-4.39c-4.07-2.93-6.1-7.68-6.1-14.26Z"
      />
      <path
        fill="var(--text)"
        d="M179.41,142.77V0h38.57v111.62h54.98v31.15h-93.55Z"
      />
      <path
        fill="var(--text)"
        d="M287.82,142.77V0h38.57v111.62h54.98v31.15h-93.55Z"
      />
      <path
        fill="var(--primary)"
        d="M426.01,92.38h-32.23L388.8,0h42.19l-4.98,92.38ZM389.19,126.56c0-6.9,2.03-11.75,6.1-14.55,4.07-2.8,8.9-4.2,14.5-4.2s10.29,1.4,14.26,4.2c3.97,2.8,5.96,7.65,5.96,14.55s-1.99,11.33-5.96,14.26c-3.97,2.93-8.72,4.39-14.26,4.39s-10.43-1.46-14.5-4.39c-4.07-2.93-6.1-7.68-6.1-14.26Z"
      />
      <path
        fill="var(--text)"
        d="M509.22,142.77h-38.57V31.54h-34.86V0h108.2v31.54h-34.77v111.23Z"
      />
    </svg>
  );
}

