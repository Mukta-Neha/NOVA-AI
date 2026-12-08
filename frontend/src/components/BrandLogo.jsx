import { Sparkles } from 'lucide-react';

const BrandLogo = ({ size = 'md', showText = true }) => {
  const boxSize =
    size === 'lg'
      ? 'h-12 w-12 rounded-2xl'
      : size === 'sm'
      ? 'h-7 w-7 rounded-lg'
      : 'h-8 w-8 rounded-xl';
  const iconSize = size === 'lg' ? 23 : size === 'sm' ? 14 : 17;

  return (
    <div className="flex items-center gap-2.5 select-none">
      <div
        className={`${boxSize} flex items-center justify-center bg-gradient-to-br from-emerald-500 via-teal-500 to-sky-500 text-white shadow-sm`}
      >
        <Sparkles size={iconSize} strokeWidth={2.2} />
      </div>
      {showText && (
        <div className="flex flex-col leading-tight">
          <span className="font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 text-[15px]">
            NOVA AI
          </span>
          {size === 'lg' && (
            <span className="text-xs text-zinc-500 dark:text-zinc-400 font-normal">
              Personal AI Assistant
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export default BrandLogo;
