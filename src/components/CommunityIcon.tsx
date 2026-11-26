import React from 'react';
import {
  BookOpen,
  Briefcase,
  Building2,
  Calendar,
  Coffee,
  FileCheck2,
  GraduationCap,
  Landmark,
  MessageSquare,
  Utensils,
} from 'lucide-react';
import { CommunityDefinition } from '../types';

interface Props {
  iconName: CommunityDefinition['iconName'];
  className?: string;
}

export const CommunityIcon: React.FC<Props> = ({ iconName, className = 'w-4 h-4' }) => {
  switch (iconName) {
    case 'MessageSquare':
      return <MessageSquare className={className} />;
    case 'Building2':
      return <Building2 className={className} />;
    case 'Utensils':
      return <Utensils className={className} />;
    case 'BookOpen':
      return <BookOpen className={className} />;
    case 'GraduationCap':
      return <GraduationCap className={className} />;
    case 'Briefcase':
      return <Briefcase className={className} />;
    case 'Landmark':
      return <Landmark className={className} />;
    case 'Calendar':
      return <Calendar className={className} />;
    case 'Coffee':
      return <Coffee className={className} />;
    case 'FileCheck2':
      return <FileCheck2 className={className} />;
  }
};
