const invented = { title: "Help Max", story: "Luna is blind and from Penang.", need: "RM 900 for food" };
/** The replies of the model stub. Each has a fact that the shelter did not give: a place, an illness, a name or an amount. */
export const replies = {
  "an extra field": JSON.stringify({ template: "warm", story: invented.story }),
  "a full draft": JSON.stringify(invented),
  "free text": invented.story,
  "a fact as the template": JSON.stringify({ template: invented.story }),
};
