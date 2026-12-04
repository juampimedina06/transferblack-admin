import React from 'react';
import { Badge } from '../../components/common';
import type { PromotionComputedStatus } from '../../../core/promotions/interfaces/promotion.interface';

interface PromotionStatusBadgeProps {
  status: PromotionComputedStatus;
}

export const PromotionStatusBadge: React.FC<PromotionStatusBadgeProps> = ({ status }) => {
  switch (status) {
    case 'active':
      return (
        <Badge variant="success" dot>
          Activa
        </Badge>
      );
    case 'scheduled':
      return (
        <Badge variant="purple" dot>
          Programada
        </Badge>
      );
    case 'paused':
      return (
        <Badge variant="warning" dot>
          Pausada
        </Badge>
      );
    case 'ended':
      return <Badge variant="default">Finalizada</Badge>;
    default:
      return <Badge variant="default">{status}</Badge>;
  }
};
