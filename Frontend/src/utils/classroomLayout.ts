export type ClassroomLayoutPreference =
  | "auto"
  | "gallery";

export type ClassroomLayout =
  | "solo"
  | "spotlight"
  | "filmstrip"
  | "lecture"
  | "gallery";

export function resolveClassroomLayout(
  learnerCount: number,
  hasTeacher: boolean,
  preference: ClassroomLayoutPreference,
): ClassroomLayout {
  if (!hasTeacher || preference === "gallery") {
    return "gallery";
  }

  if (learnerCount === 0) {
    return "solo";
  }

  if (learnerCount <= 4) {
    return "spotlight";
  }

  if (learnerCount <= 15) {
    return "filmstrip";
  }

  return "lecture";
}