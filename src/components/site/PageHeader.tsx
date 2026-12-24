import { ReactNode } from "react";

type PageHeaderProps = {
  eyebrow: string;
  title: ReactNode;
  description?: string;
  icon?: ReactNode;
};

export function PageHeader({ eyebrow, title, description, icon }: PageHeaderProps) {
  return (
    <div className="mb-8 max-w-3xl">
      <div className="chip">
        {icon}
        <span>{eyebrow}</span>
      </div>
      <h1 className="text-gradient mt-4 text-3xl font-semibold tracking-tight sm:text-4xl lg:text-[2.6rem] lg:leading-tight">
        {title}
      </h1>
      {description && <p className="mt-3 text-sm leading-relaxed text-stone-600 sm:text-base">{description}</p>}
    </div>
  );
}
