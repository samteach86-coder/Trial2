export interface StoryStarter {
  title: string;
  emoji: string;
  category: string;
  starterText: string;
  suggestedNormalEnding: string;
}

export const STORY_STARTERS: StoryStarter[] = [
  {
    title: "The Friendly Dragon",
    emoji: "🐉",
    category: "Fantasy Adventure",
    starterText: "A brave knight mounts his white horse and treks up the jagged mountain to fight a massive red dragon, intending to rescue a captured princess.",
    suggestedNormalEnding: "The knight fights the dragon, wins a tough sword battle, and carries the princess home."
  },
  {
    title: "Spooky Science Lab",
    emoji: "🧪",
    category: "Mystery",
    starterText: "Late at night, two curious fifth graders sneak into the school's old basement science laboratory because they saw a glowing green light shining under the door.",
    suggestedNormalEnding: "They find a glow-in-the-dark experiment left turned on by their teacher and safely switch it off."
  },
  {
    title: "The Talking Squirrel",
    emoji: "🐿️",
    category: "Life & Comedy",
    starterText: "Leo is eating a peanut butter sandwich in the park when a small grey squirrel sits next to him, clears its throat, and speaks in a very polite voice.",
    suggestedNormalEnding: "The squirrel asks for a bite of the sandwich, eats it happily, and then scurries up a tree."
  },
  {
    title: "The Mysterious Key",
    emoji: "🔑",
    category: "Adventure",
    starterText: "While building a sandcastle at the town beach, Maya hits something metallic and digs up a beautiful rusty key with a little tag that says 'DO NOT OPEN'.",
    suggestedNormalEnding: "Maya takes it home and puts it in her treasure box as a cool beach souvenir."
  }
];
