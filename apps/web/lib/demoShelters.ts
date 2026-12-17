import type { Animal, Shelter, Species } from "./demoTypes";

/** The demo shelters and animals. All are invented demo data. */

export const shelters: Shelter[] = [
  { id: "paws-haven-kl", name: "Paws Haven KL", location: "kuala-lumpur" },
  { id: "selangor-stray-care", name: "Selangor Stray Care", location: "selangor" },
  { id: "island-animal-rescue", name: "Island Animal Rescue", location: "penang" },
  { id: "johor-furry-friends", name: "Johor Furry Friends", location: "johor" },
];

const image = (species: Species) => `/demo/${species}.svg`;

export const animals: Animal[] = [
  { id: "milo", name: "Milo", species: "cat", shelterId: "paws-haven-kl", image: image("cat") },
  { id: "bella", name: "Bella", species: "dog", shelterId: "selangor-stray-care", image: image("dog") },
  { id: "coco", name: "Coco", species: "rabbit", shelterId: "island-animal-rescue", image: image("rabbit") },
  { id: "lucky", name: "Lucky", species: "dog", shelterId: "johor-furry-friends", image: image("dog") },
  { id: "oyen", name: "Oyen", species: "cat", shelterId: "selangor-stray-care", image: image("cat") },
  { id: "putih", name: "Putih", species: "rabbit", shelterId: "paws-haven-kl", image: image("rabbit") },
  { id: "rimau", name: "Rimau", species: "cat", shelterId: "island-animal-rescue", image: image("cat") },
  { id: "max", name: "Max", species: "dog", shelterId: "paws-haven-kl", image: image("dog") },
  // Animals of campaigns that are not public yet. Only the shelter dashboard shows them.
  { id: "tompok", name: "Tompok", species: "cat", shelterId: "paws-haven-kl", image: image("cat") },
  { id: "gebu", name: "Gebu", species: "rabbit", shelterId: "paws-haven-kl", image: image("rabbit") },
];
