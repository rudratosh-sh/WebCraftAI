'use client';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { MoreHorizontal, Edit, Ban, UserCheck, Coins } from 'lucide-react';

interface UserActionsMenuProps {
  userId: number;
  status: string;
  onEdit: () => void;
  onSuspend: () => void;
  onImpersonate: () => void;
  onAdjustCredits: () => void;
}

export function UserActionsMenu({
  userId,
  status,
  onEdit,
  onSuspend,
  onImpersonate,
  onAdjustCredits,
}: UserActionsMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="p-2 hover:bg-[var(--bg-surface-raised)] rounded">
        <MoreHorizontal className="h-4 w-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={onEdit}>
          <Edit className="mr-2 h-4 w-4" />
          Edit
        </DropdownMenuItem>
        <DropdownMenuItem onClick={onSuspend}>
          <Ban className="mr-2 h-4 w-4" />
          {status === 'suspended' ? 'Activate' : 'Suspend'}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={onImpersonate}>
          <UserCheck className="mr-2 h-4 w-4" />
          Impersonate
        </DropdownMenuItem>
        <DropdownMenuItem onClick={onAdjustCredits}>
          <Coins className="mr-2 h-4 w-4" />
          Adjust Credits
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
