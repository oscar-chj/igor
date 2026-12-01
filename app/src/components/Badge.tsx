import { GROUP_INFO, type Group } from "../lib/groups";

/** A GHS-style diamond carrying the storage group code. */
export function GroupDiamond({ group, size = 26 }: { group: Group | null; size?: number }) {
  const color = group ? GROUP_INFO[group].color : "#556";
  return (
    <span className="diamond" style={{ width: size, height: size, ["--c" as string]: color }} title={group ? GROUP_INFO[group].label : "Unclassified"}>
      <span>{group ?? "??"}</span>
    </span>
  );
}

export function GroupChip({ group }: { group: Group | null }) {
  return (
    <span className="chip" style={{ ["--c" as string]: group ? GROUP_INFO[group].color : "#667" }}>
      <GroupDiamond group={group} size={18} />
      {group ? GROUP_INFO[group].label : "Unclassified"}
    </span>
  );
}
