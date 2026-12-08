/*
 * Update 37: photo credits shown under photos that need them.
 * Key = the photo file name without .jpg (for example "district-colombo").
 * Example:
 *   "district-colombo": "Photo: Jane Perera, CC BY-SA 4.0, via Wikimedia Commons",
 * Leave out photos that need no credit (your own, Unsplash, Pexels).
 */
export const photoCredits: Record<string, string> = {
  // "district-colombo": "Photo: Name, licence, via Wikimedia Commons",
  // Update 37b: the 25 district pictures are AI-generated illustrations.
  "district-colombo": "AI-generated illustration of Lotus Tower, not a photograph",
  "district-gampaha": "AI-generated illustration of Henarathgoda Botanical Garden, not a photograph",
  "district-kalutara": "AI-generated illustration of Kalutara Bodhiya, not a photograph",
  "district-kandy": "AI-generated illustration of Sri Dalada Maligawa, not a photograph",
  "district-matale": "AI-generated illustration of Aluvihara Rock Temple, not a photograph",
  "district-nuwara-eliya": "AI-generated illustration of Gregory Lake, not a photograph",
  "district-kegalle": "AI-generated illustration of Pinnawala Elephant Orphanage, not a photograph",
  "district-ratnapura": "AI-generated illustration of Maha Saman Devalaya, not a photograph",
  "district-galle": "AI-generated illustration of Galle Fort, not a photograph",
  "district-matara": "AI-generated illustration of Dondra Lighthouse, not a photograph",
  "district-hambantota": "AI-generated illustration of Magampura Port, not a photograph",
  "district-jaffna": "AI-generated illustration of Nallur Kandaswamy Kovil, not a photograph",
  "district-kilinochchi": "AI-generated illustration of Elephant Pass Memorial, not a photograph",
  "district-mannar": "AI-generated illustration of Mannar Lighthouse, not a photograph",
  "district-vavuniya": "AI-generated illustration of Clock Tower, not a photograph",
  "district-mullaitivu": "AI-generated illustration of Nanthi Kadal Lagoon, not a photograph",
  "district-batticaloa": "AI-generated illustration of Kallady Bridge, not a photograph",
  "district-ampara": "AI-generated illustration of Deegavapi Stupa, not a photograph",
  "district-trincomalee": "AI-generated illustration of Koneswaram Temple, not a photograph",
  "district-kurunegala": "AI-generated illustration of Ethugala Rock Buddha Statue, not a photograph",
  "district-puttalam": "AI-generated illustration of Kalpitiya Dutch Fort, not a photograph",
  "district-anuradhapura": "AI-generated illustration of Ruwanwelisaya, not a photograph",
  "district-polonnaruwa": "AI-generated illustration of Gal Vihara, not a photograph",
  "district-badulla": "AI-generated illustration of Dunhinda Falls, not a photograph",
  "district-monaragala": "AI-generated illustration of Maligawila Buddha Statue, not a photograph",
};
