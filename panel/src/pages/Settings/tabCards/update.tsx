import UpdatePage from "@/pages/UpdatePage";
import type { SettingsCardProps } from "../utils";

// Update ist ein normaler Settings-Tab wie General/FXServer/Discord.
// Die komplette Update-/Changelog-/Auto-Neustart-Logik bleibt in UpdatePage.
export default function ConfigCardUpdate(_props: SettingsCardProps) {
    return <UpdatePage embedded />;
}
