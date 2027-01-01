import { api } from "../axeStates/users";
import { addPhoto } from "../b32t/photo";
import type { Session } from "../b194/setup";
import { post } from "../donate/b138/shelters";
import { nameOf, type Case } from "./cases";

/** A campaign in review with the age text of the case. With no age, the request has no age. It gives the id. */
export async function inReview(member: Session, shelter: string, item: Case): Promise<string> {
  const evidence = { name: "vet.pdf", type: "application/pdf" };
  const facts = { animal_name: nameOf(item), species: item.species, care_need: "Eye surgery", target: 300, evidence };
  const body = { locale: "en", facts: item.age ? { ...facts, age: item.age } : facts };
  const { id } = await post(member, `/shelters/${shelter}/campaigns`, body);
  await addPhoto(member, `${api}/shelters/${shelter}/campaigns/${id}`, {});
  await post(member, `/shelters/${shelter}/campaigns/${id}/publish`, { revision: 1 });
  return id;
}
