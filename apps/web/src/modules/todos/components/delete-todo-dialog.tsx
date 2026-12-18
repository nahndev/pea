'use client';

import { Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@tomato/ui';

interface DeleteTodoDialogProps {
  title: string;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onDelete: () => void;
}

export function DeleteTodoDialog({ title, isOpen, onOpenChange, onDelete }: DeleteTodoDialogProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete todo</DialogTitle>
          <DialogDescription>
            Deletes <span className="font-medium text-foreground">{title}</span>. This cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" variant="ghost" intent="neutral" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            intent="danger"
            onClick={() => {
              onOpenChange(false);
              onDelete();
            }}
          >
            Delete todo
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
