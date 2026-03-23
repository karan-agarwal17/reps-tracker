// Field configurations for each activity type (controls which form fields appear)
export const DEFAULT_ACTIVITY_CONFIGS: Record<string, {
  subtypes?: { value: string; label: string; needsTime?: boolean; needsHoles?: boolean }[];
  needsTime?: boolean;
  needsDistance?: boolean;
  matchTypes?: { value: string; label: string }[];
}> = {
  Golf: {
    subtypes: [
      { value: "simulator", label: "Simulator", needsTime: true },
      { value: "range", label: "Range", needsTime: true },
      { value: "course", label: "Course", needsHoles: true },
    ],
  },
  Badminton: {
    needsTime: true,
    matchTypes: [
      { value: "singles", label: "Singles" },
      { value: "doubles", label: "Doubles" },
      { value: "mixed", label: "Mixed" },
    ],
  },
  Swimming: { needsTime: true },
  Hiking: { needsTime: true, needsDistance: true },
  Soccer: { needsTime: true },
  Other: { needsTime: true },
};

export const DEFAULT_ACTIVITY_TYPES = ["Golf", "Badminton", "Swimming", "Hiking", "Soccer", "Other"];
