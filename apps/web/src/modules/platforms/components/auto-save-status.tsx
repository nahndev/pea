interface AutoSaveStatusProps {
  isSaving: boolean;
  isSaved: boolean;
  /** Changes are kept back by invalid fields */
  isInvalid: boolean;
}

const statusText = ({ isSaving, isSaved, isInvalid }: AutoSaveStatusProps) => {
  if (isSaving) return 'Saving…';
  if (isInvalid) return 'Not saved: fix the fields above';
  if (isSaved) return 'Saved';
  return 'Changes are saved automatically';
};

export function AutoSaveStatus(props: AutoSaveStatusProps) {
  return (
    <span role="status" className="text-xs text-muted-foreground">
      {statusText(props)}
    </span>
  );
}
