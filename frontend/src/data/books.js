import secretHistoryCover from "../assets/covers/secret-history.svg";
import frankensteinCover from "../assets/covers/frankenstein.svg";
import janeEyreCover from "../assets/covers/jane-eyre.svg";
import prideAndPrejudiceCover from "../assets/covers/pride-and-prejudice.svg";
import dorianGrayCover from "../assets/covers/dorian-gray.svg";
import wutheringHeightsCover from "../assets/covers/wuthering-heights.svg";

export const books = [
  {
    id: 1,
    title: "The Secret History",
    author: "Donna Tartt",
    category: "Literary Fiction",
    price: "$18.00",
    tone: "navy",
    coverImage: secretHistoryCover,
    available: true,
    description:
      "Under the influence of their charismatic classics professor, a group of clever, eccentric students at an elite New England college discover a way of thinking and living that is a world away from their contemporaries. A spellbinding story of beauty, obsession, and the price of belonging.",
    rating: 4.8,
    reviews: "128 reader reviews",
    isbn: "9781400031702",
    format: "Paperback",
    pages: "576",
    language: "English",
    publisher: "Vintage · 2004",
    editorPick: true,
    editorNote: {
      quote:
        "For anyone who has ever fallen a little too deeply in love with a world of ideas.",
      copy:
        "Read it for the atmosphere. Stay for the beautifully unsettling questions.",
    },
  },
  {
    id: 2,
    title: "Frankenstein",
    author: "Mary Shelley",
    category: "Gothic Fiction",
    price: "$14.00",
    tone: "green",
    coverImage: frankensteinCover,
    available: true,
    description:
      "Victor Frankenstein creates life, only to confront the consequences of his ambition and the loneliness of the being he brought into the world.",
  },
  {
    id: 3,
    title: "Jane Eyre",
    author: "Charlotte Bronte",
    category: "Classics",
    price: "$16.00",
    tone: "rose",
    coverImage: janeEyreCover,
    available: true,
    description:
      "Orphaned Jane Eyre grows into an independent young woman and governess, finding love and mystery at Thornfield Hall.",
  },
  {
    id: 4,
    title: "Pride and Prejudice",
    author: "Jane Austen",
    category: "Classics",
    price: "$15.00",
    tone: "gold",
    coverImage: prideAndPrejudiceCover,
    available: true,
    description:
      "Elizabeth Bennet navigates family expectations, first impressions, and the possibility of love in Jane Austen’s celebrated novel.",
  },
  {
    id: 5,
    title: "The Picture of Dorian Gray",
    author: "Oscar Wilde",
    category: "Gothic Fiction",
    price: "$14.00",
    tone: "plum",
    coverImage: dorianGrayCover,
    available: true,
    description:
      "A portrait becomes a haunting record of Dorian Gray’s choices as he tries to preserve his youth and evade their consequences.",
  },
  {
    id: 6,
    title: "Wuthering Heights",
    author: "Emily Bronte",
    category: "Classics",
    price: "$16.00",
    tone: "navy",
    coverImage: wutheringHeightsCover,
    available: true,
    description:
      "Set on the Yorkshire moors, Emily Bronte’s novel follows generations shaped by fierce love, loss, and revenge.",
  },
];
