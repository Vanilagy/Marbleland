import { GameType } from "../../shared/types";
import { Mission } from "./mission"

export interface GameConfig {
    id: string,
    name: string,
    playUrl?: string,
    leaderboardTitle?: string,
    leaderboardQueryUrl?: string,
    canPlayMission: (mission: Mission) => boolean
}

export const gameConfig: GameConfig[] = [
    {
        id: "marbleblast",
        name: "marbleblast.com",
        leaderboardQueryUrl: "https://marbleblast.com/pq/leader/api/Score/GetMarblelandScoresApi.php?missionId={id}",
        canPlayMission: (mission) => {
            return (mission.gameType === GameType.SinglePlayer); // Show leaderboards only for SP levels
        }
    },
    {
        id: "webport",
        name: "MBW",
        leaderboardTitle: "Marble Blast Web",
        playUrl: "http://marbleblast.vaniverse.io/?play={id}",
        leaderboardQueryUrl: "http://marbleblast.vaniverse.io/api/marbleland_scores?id={id}",
        canPlayMission: (mission) => {
            if (!["mbg", "mbw"].includes(mission.datablockCompatibility))
                return false;
            if (!["gold", "platinum", "ultra"].includes(mission.modification))
                return false;
            if (mission.info.gamemode && mission.info.gamemode !== "null" && mission.info.gamemode !== "")
                return false;
            if (mission.gameType === GameType.Multiplayer)
                return false;
            return true;
        }
    },
    {
        id: "mbghaxe",
        name: "MBG Haxe Port",
        playUrl: "https://marbleblastgold.randomityguy.me/?play={id}",
        canPlayMission: (mission) => {
            if (!["mbg"].includes(mission.datablockCompatibility))
                return false;
            if (mission.modification !== "gold")
                return false;
            if (mission.info.game && mission.info.gamemode !== "null" && mission.info.gamemode !== "")
                return false;
            if (mission.gameType === GameType.Multiplayer)
                return false;
            return true;
        }
    },
    {
        id: "mbphaxe",
        name: "MBP Haxe Port",
        playUrl: "https://marbleblast.randomityguy.me/?play={id}",
        leaderboardTitle: "Haxe Port",
        leaderboardQueryUrl: "https://lb.randomityguy.me/api/marbleland_scores?id={id}",
        canPlayMission: (mission) => {
            if (!["mbg", "mbw"].includes(mission.datablockCompatibility))
                return false;
            if (mission.info.gamemode && mission.info.gamemode !== "null" && mission.info.gamemode !== "")
                return false;
            if (mission.gameType === GameType.Multiplayer)
                return false;
            return true;
        }
    },
    {
        id: "mbuhaxe",
        name: "MBU Haxe Port",
        playUrl: "https://marbleblastultra.randomityguy.me/?play={id}",
        leaderboardQueryUrl: "https://lb.randomityguy.me/api/marbleland_scores_mbu?id={id}",
        canPlayMission: (mission) => {
            if (!["mbg", "mbw", "mbu"].includes(mission.datablockCompatibility))
                return false;
            if (mission.modification !== "ultra")
                return false;
            if (mission.info.gamemode && mission.info.gamemode !== "null" && mission.info.gamemode !== "hunt" && mission.info.gamemode !== "")
                return false;
            if (mission.gameType === GameType.Multiplayer)
                return false;
            return true;
        }
    },
    {
        id: "pqhaxe",
        name: "PQ Haxe Port",
        playUrl: "https://platinumquest.randomityguy.me/?play={id}",
        leaderboardQueryUrl: "https://lb.randomityguy.me/api/marbleland_scores?id={id}",
        canPlayMission: (mission) => {
            const isMultiplayer = mission.gameType === GameType.Multiplayer;
            const gameMode = mission.info.gamemode;
            if (gameMode === undefined || gameMode === "null" || gameMode === "") {
                if (!isMultiplayer && !["pq", "mbu"].includes(mission.datablockCompatibility))
                    return false;
            }
            if (mission.hasCustomCode)
                return false;
            if (gameMode !== undefined) {
                const compatibleModes = [
                    "",
                    "null",
                    "normal",
                    "hunt",
                    "2d",
                    "quota",
                    "madness",
                    "gemmadness",
                    "consistency",
                    "haste",
                    "laps"
                ];
                var split = gameMode.split(' ');
                var compatible = true;
                for (const mode of split) {
                    if (!compatibleModes.includes(mode)) {
                        compatible = false;
                        break; // skip it!
                    }
                }
                if (!compatible)
                    return false;
            }
            return true;
        }
    },
]