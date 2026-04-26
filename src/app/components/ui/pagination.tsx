import { motion } from 'motion/react';
import { ChevronLeft, ChevronRight, MoreHorizontal } from 'lucide-react';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  className?: string;
}

export function Pagination({
  currentPage,
  totalPages,
  onPageChange,
  className = '',
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const renderPageButtons = () => {
    const pages = [];
    const showEllipsis = totalPages > 7;

    if (!showEllipsis) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(renderButton(i));
      }
    } else {
      // Logic for ellipsis
      pages.push(renderButton(1));

      if (currentPage > 3) {
        pages.push(
          <span key="ellipsis-start" className="flex h-10 w-10 items-center justify-center text-muted-foreground">
            <MoreHorizontal className="h-4 w-4" />
          </span>
        );
      }

      const start = Math.max(2, currentPage - 1);
      const end = Math.min(totalPages - 1, currentPage + 1);

      for (let i = start; i <= end; i++) {
        pages.push(renderButton(i));
      }

      if (currentPage < totalPages - 2) {
        pages.push(
          <span key="ellipsis-end" className="flex h-10 w-10 items-center justify-center text-muted-foreground">
            <MoreHorizontal className="h-4 w-4" />
          </span>
        );
      }

      pages.push(renderButton(totalPages));
    }

    return pages;
  };

  const renderButton = (page: number) => {
    const isActive = currentPage === page;

    return (
      <button
        key={page}
        onClick={() => onPageChange(page)}
        className={`relative flex h-10 w-10 items-center justify-center rounded-xl text-sm font-bold transition-soft ${
          isActive
            ? 'text-white'
            : 'text-muted-foreground hover:bg-accent hover:text-foreground'
        }`}
      >
        <span className="relative z-10">{page}</span>
        {isActive && (
          <motion.div
            layoutId="pagination-active"
            className="absolute inset-0 z-0 rounded-xl primary-gradient shadow-lg shadow-primary/20"
            transition={{ type: 'spring', bounce: 0.2, duration: 0.5 }}
          />
        )}
      </button>
    );
  };

  return (
    <div className={`flex items-center justify-center gap-2 ${className}`}>
      <button
        disabled={currentPage === 1}
        onClick={() => onPageChange(currentPage - 1)}
        className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/30 text-muted-foreground transition-soft hover:bg-accent disabled:opacity-30 disabled:hover:bg-transparent"
      >
        <ChevronLeft className="h-4.5 w-4.5" />
      </button>

      <div className="flex items-center gap-1">
        {renderPageButtons()}
      </div>

      <button
        disabled={currentPage === totalPages}
        onClick={() => onPageChange(currentPage + 1)}
        className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/30 text-muted-foreground transition-soft hover:bg-accent disabled:opacity-30 disabled:hover:bg-transparent"
      >
        <ChevronRight className="h-4.5 w-4.5" />
      </button>
    </div>
  );
}
