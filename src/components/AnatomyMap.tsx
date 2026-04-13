import React from 'react';
import { MuscleGroup } from '../types';

interface AnatomyMapProps {
  muscleProgress: Record<MuscleGroup, number>;
}

const AnatomyMap: React.FC<AnatomyMapProps> = ({ muscleProgress }) => {
  const getTierClass = (sets: number) => {
    if (sets >= 60) return 'tier-titan';
    if (sets >= 30) return 'tier-advanced';
    if (sets >= 10) return 'tier-intermediate';
    if (sets >= 1) return 'tier-beginner';
    return '';
  };

  return (
    <div className="flex flex-col md:flex-row justify-around items-center bg-black p-6 border border-zinc-800 rounded-lg gap-8">
      {/* Front View */}
      <div className="flex flex-col items-center">
        <span className="text-xs text-zinc-500 mb-2 font-mono">FRONT_VIEW</span>
        <svg viewBox="0 0 200 400" className="w-48 h-auto">
          {/* Head */}
          <circle cx="100" cy="40" r="20" fill="#222" />
          
          {/* Neck */}
          <rect x="90" y="60" width="20" height="10" fill="#222" />

          {/* Shoulders */}
          <path 
            id="muscle-shoulders-l" 
            className={`muscle ${getTierClass(muscleProgress.shoulders)}`} 
            d="M50,85 Q60,70 75,75 L75,100 L50,100 Z" 
          />
          <path 
            id="muscle-shoulders-r" 
            className={`muscle ${getTierClass(muscleProgress.shoulders)}`} 
            d="M150,85 Q140,70 125,75 L125,100 L150,100 Z" 
          />

          {/* Chest */}
          <path 
            id="muscle-chest" 
            className={`muscle ${getTierClass(muscleProgress.chest)}`} 
            d="M75,75 L125,75 L125,120 L100,130 L75,120 Z" 
          />

          {/* Abs */}
          <path 
            id="muscle-abs" 
            className={`muscle ${getTierClass(muscleProgress.abs)}`} 
            d="M80,135 L120,135 L120,190 L80,190 Z" 
          />

          {/* Biceps */}
          <path 
            id="muscle-biceps-l" 
            className={`muscle ${getTierClass(muscleProgress.biceps)}`} 
            d="M50,105 L70,105 L70,150 L50,150 Z" 
          />
          <path 
            id="muscle-biceps-r" 
            className={`muscle ${getTierClass(muscleProgress.biceps)}`} 
            d="M130,105 L150,105 L150,150 L130,150 Z" 
          />

          {/* Forearms */}
          <path 
            id="muscle-forearms-l" 
            className={`muscle ${getTierClass(muscleProgress.forearms)}`} 
            d="M45,155 L65,155 L60,210 L50,210 Z" 
          />
          <path 
            id="muscle-forearms-r" 
            className={`muscle ${getTierClass(muscleProgress.forearms)}`} 
            d="M135,155 L155,155 L150,210 L140,210 Z" 
          />

          {/* Quads */}
          <path 
            id="muscle-quads-l" 
            className={`muscle ${getTierClass(muscleProgress.quads)}`} 
            d="M75,200 L95,200 L95,280 L75,280 Z" 
          />
          <path 
            id="muscle-quads-r" 
            className={`muscle ${getTierClass(muscleProgress.quads)}`} 
            d="M105,200 L125,200 L125,280 L105,280 Z" 
          />

          {/* Calves */}
          <path 
            id="muscle-calves-l" 
            className={`muscle ${getTierClass(muscleProgress.calves)}`} 
            d="M75,290 L95,290 L90,360 L80,360 Z" 
          />
          <path 
            id="muscle-calves-r" 
            className={`muscle ${getTierClass(muscleProgress.calves)}`} 
            d="M105,290 L125,290 L120,360 L110,360 Z" 
          />
        </svg>
      </div>

      {/* Back View */}
      <div className="flex flex-col items-center">
        <span className="text-xs text-zinc-500 mb-2 font-mono">BACK_VIEW</span>
        <svg viewBox="0 0 200 400" className="w-48 h-auto">
          {/* Head Back */}
          <circle cx="100" cy="40" r="20" fill="#222" />
          
          {/* Traps */}
          <path 
            id="muscle-traps" 
            className={`muscle ${getTierClass(muscleProgress.traps)}`} 
            d="M80,60 L120,60 L130,80 L70,80 Z" 
          />

          {/* Shoulders Back */}
          <path 
            id="muscle-shoulders-back-l" 
            className={`muscle ${getTierClass(muscleProgress.shoulders)}`} 
            d="M50,85 Q60,70 75,75 L75,100 L50,100 Z" 
          />
          <path 
            id="muscle-shoulders-back-r" 
            className={`muscle ${getTierClass(muscleProgress.shoulders)}`} 
            d="M150,85 Q140,70 125,75 L125,100 L150,100 Z" 
          />

          {/* Lats */}
          <path 
            id="muscle-lats" 
            className={`muscle ${getTierClass(muscleProgress.lats)}`} 
            d="M75,85 L125,85 L120,150 L100,160 L80,150 Z" 
          />

          {/* Lower Back */}
          <path 
            id="muscle-lower_back" 
            className={`muscle ${getTierClass(muscleProgress.lower_back)}`} 
            d="M80,155 L120,155 L115,190 L85,190 Z" 
          />

          {/* Triceps */}
          <path 
            id="muscle-triceps-l" 
            className={`muscle ${getTierClass(muscleProgress.triceps)}`} 
            d="M50,105 L70,105 L70,150 L50,150 Z" 
          />
          <path 
            id="muscle-triceps-r" 
            className={`muscle ${getTierClass(muscleProgress.triceps)}`} 
            d="M130,105 L150,105 L150,150 L130,150 Z" 
          />

          {/* Hamstrings */}
          <path 
            id="muscle-hamstrings-l" 
            className={`muscle ${getTierClass(muscleProgress.hamstrings)}`} 
            d="M75,200 L95,200 L95,280 L75,280 Z" 
          />
          <path 
            id="muscle-hamstrings-r" 
            className={`muscle ${getTierClass(muscleProgress.hamstrings)}`} 
            d="M105,200 L125,200 L125,280 L105,280 Z" 
          />

          {/* Calves Back */}
          <path 
            id="muscle-calves-back-l" 
            className={`muscle ${getTierClass(muscleProgress.calves)}`} 
            d="M75,290 L95,290 L90,360 L80,360 Z" 
          />
          <path 
            id="muscle-calves-back-r" 
            className={`muscle ${getTierClass(muscleProgress.calves)}`} 
            d="M105,290 L125,290 L120,360 L110,360 Z" 
          />
        </svg>
      </div>
    </div>
  );
};

export default AnatomyMap;
