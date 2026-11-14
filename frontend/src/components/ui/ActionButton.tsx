import type { ReactNode, ComponentType } from 'react';

interface ActionButtonProps {
  children: ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  icon?: ComponentType<{ className?: string }>;
  iconPosition?: 'left' | 'right';
  disabled?: boolean;
  type?: 'button' | 'submit' | 'reset';
  className?: string;
  size?: 'sm' | 'md';
  title?: string;
}

export function ActionButton({
  children,
  onClick,
  variant = 'secondary',
  icon: Icon,
  iconPosition = 'left',
  disabled = false,
  type = 'button',
  className = '',
  size = 'md',
  title,
}: ActionButtonProps) {
  const sizeStyles = {
    sm: 'h-9 px-3 text-xs gap-1.5',
    md: 'h-10 px-4 text-sm gap-2',
  };

  const variantStyles = {
    primary:
      'bg-forest hover:bg-forest-2 active:bg-forest-2 text-white',
    secondary:
      'bg-surface border border-line hover:bg-sunk text-ink',
    ghost:
      'bg-transparent hover:bg-sunk text-ink-2 hover:text-ink',
    danger:
      'bg-[#F6E1DC] border border-transparent hover:bg-[#F0D2CB] text-[#8F2F22]',
  };

  const iconSize = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4';

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`inline-flex items-center justify-center rounded-lg font-medium transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed ${sizeStyles[size]} ${variantStyles[variant]} ${className}`}
    >
      {Icon && iconPosition === 'left' && <Icon className={iconSize} />}
      {children}
      {Icon && iconPosition === 'right' && <Icon className={iconSize} />}
    </button>
  );
}
