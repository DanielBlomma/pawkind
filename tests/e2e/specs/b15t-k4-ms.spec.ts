import { test } from "./b15t";
import { checkNoClaim } from "./b15t-k4";

const card = (name: string, shelter: string, progress: string) =>
  [name, "Demo", shelter, "Jumlah simulasi anda", "RM 250", "Kemajuan awam kempen", progress];

test("/ms/sponsors/dashboard shows only the amount and the progress and makes no impact claim", async ({ page }) => {
  await checkNoClaim(page, "ms", [
    "Papan pemuka penaja anda",
    "Tajaan simulasi – tiada wang sebenar berpindah",
    "Simulasi",
    "Anda tidak perlu akaun atau nama syarikat. Demo ini tidak pernah meminta butiran kad.",
    "Setiap kempen menunjukkan jumlah tajaan simulasi anda dan kemajuan awamnya. Tajaan anda tidak mengubah kemajuan ini.",
    "Ilustrasi – bukan impak yang disahkan",
    ...card("Vaksin untuk Milo", "Paws Haven KL", "RM 120 terkumpul daripada RM 500 (24%)"),
    ...card("Tempat selamat untuk Lucky", "Johor Furry Friends", "RM 300 terkumpul daripada RM 1,200 (25%)"),
    "Taja lebih banyak kempen",
  ], "Ilustrasi – bukan impak yang disahkan",
  /(membantu|bantuan anda|menyelamatkan|diselamatkan|nyawa|hidangan|memberi makan|divaksin|impak|disahkan|berkat|hasil tajaan)/i);
});
