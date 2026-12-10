import { ChevronsUpDown } from "lucide-react";
import { Choice } from "./Choice";
import { YoutubeIcon } from "./YoutubeIcon";
import { channelOf, setActiveProfile, useProfiles } from "../lib/profile";

/** Topo dos painéis: o canal ativo; ao clicar, troca de perfil. */
export function ChannelSwitch({ netIcon }: { netIcon?: boolean }) {
  const { profiles, active } = useProfiles();
  const channel = channelOf(active);
  return (
    <Choice
      className="channel"
      label="Canal"
      value={active.id}
      options={profiles.map((p) => [p.id, `${p.name} · ${channelOf(p).network}`])}
      onChange={setActiveProfile}
    >
      <span className="avatar">{channel.initials}</span>
      <span className={netIcon ? "names g3" : "names"}>
        <span className="name">{channel.name}</span>
        <span className={netIcon ? "detail net" : "detail"}>
          {netIcon && <YoutubeIcon />}
          {channel.network} · {channel.language}
        </span>
      </span>
      <ChevronsUpDown />
    </Choice>
  );
}
