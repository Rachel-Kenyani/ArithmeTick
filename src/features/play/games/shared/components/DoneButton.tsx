import Button from "@/components/ui/Button";
import { CheckIcon } from "@/components/ui/icons";
import { Lockable } from "@/features/play/games/shared/playLock";

export function DoneButton({ count, onPress }: Readonly<{ count: number; onPress: () => void }>) {
  return (
    <Lockable style={{ alignSelf: "center" }}>
      <Button
        size="md"
        variant="sun"
        fullWidth={false}
        icon={<CheckIcon />}
        disabled={count === 0}
        onPress={onPress}
        accessibilityLabel="Done. Check my answer"
      >
        Done
      </Button>
    </Lockable>
  );
}
