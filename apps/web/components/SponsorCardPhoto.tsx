import Image from "next/image";

/**
 * The photo area at the top of a sponsor campaign card, as on a Discover card (B-78). The demo drawing of the species
 * is decorative, because the text of the card gives the animal (#2192).
 */
export function SponsorCardPhoto({ image }: { image: string }) {
  return (
    <div className="card-photo">
      <Image className="browse-image" src={image} alt="" width={160} height={90} unoptimized />
    </div>
  );
}
