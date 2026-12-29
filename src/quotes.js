// Lines from public domain books: [text, source, author]. The wording was
// checked against the Project Gutenberg editions. Words such as "he said" are
// left out, and dashes that keyboards cannot type became commas.
const QUOTES = [
  [
    "I'm not afraid of storms, for I'm learning how to sail my ship.",
    "Little Women",
    "Louisa May Alcott",
  ],
  [
    "Christmas won't be Christmas without any presents.",
    "Little Women",
    "Louisa May Alcott",
  ],
  ["Love is a great beautifier.", "Little Women", "Louisa May Alcott"],
  [
    "If I loved you less, I might be able to talk about it more.",
    "Emma",
    "Jane Austen",
  ],
  [
    "Silly things do cease to be silly if they are done by sensible people in an impudent way.",
    "Emma",
    "Jane Austen",
  ],
  [
    "It is a truth universally acknowledged, that a single man in possession of a good fortune, must be in want of a wife.",
    "Pride and Prejudice",
    "Jane Austen",
  ],
  [
    "I could easily forgive his pride, if he had not mortified mine.",
    "Pride and Prejudice",
    "Jane Austen",
  ],
  [
    "For what do we live, but to make sport for our neighbours, and laugh at them in our turn?",
    "Pride and Prejudice",
    "Jane Austen",
  ],
  [
    "There is a stubbornness about me that never can bear to be frightened at the will of others. My courage always rises with every attempt to intimidate me.",
    "Pride and Prejudice",
    "Jane Austen",
  ],
  [
    "Vanity and pride are different things, though the words are often used synonymously. A person may be proud without being vain. Pride relates more to our opinion of ourselves; vanity to what we would have others think of us.",
    "Pride and Prejudice",
    "Jane Austen",
  ],
  [
    "I declare after all there is no enjoyment like reading! How much sooner one tires of anything than of a book!",
    "Pride and Prejudice",
    "Jane Austen",
  ],
  [
    "It is not time or opportunity that is to determine intimacy; it is disposition alone.",
    "Sense and Sensibility",
    "Jane Austen",
  ],
  [
    "Know your own happiness. You want nothing but patience; or give it a more fascinating name, call it hope.",
    "Sense and Sensibility",
    "Jane Austen",
  ],
  ["All children, except one, grow up.", "Peter Pan", "J. M. Barrie"],
  ["To die will be an awfully big adventure.", "Peter Pan", "J. M. Barrie"],
  [
    "When the first baby laughed for the first time, its laugh broke into a thousand pieces, and they all went skipping about, and that was the beginning of fairies.",
    "Peter Pan",
    "J. M. Barrie",
  ],
  [
    "There is no place like home.",
    "The Wonderful Wizard of Oz",
    "L. Frank Baum",
  ],
  [
    "True courage is in facing danger when you are afraid, and that kind of courage you have in plenty.",
    "The Wonderful Wizard of Oz",
    "L. Frank Baum",
  ],
  [
    "I shall take the heart, for brains do not make one happy, and happiness is the best thing in the world.",
    "The Wonderful Wizard of Oz",
    "L. Frank Baum",
  ],
  [
    "I am no bird; and no net ensnares me: I am a free human being with an independent will.",
    "Jane Eyre",
    "Charlotte Brontë",
  ],
  [
    "I would always rather be happy than dignified.",
    "Jane Eyre",
    "Charlotte Brontë",
  ],
  [
    "Life appears to me too short to be spent in nursing animosity or registering wrongs.",
    "Jane Eyre",
    "Charlotte Brontë",
  ],
  [
    "It is in vain to say human beings ought to be satisfied with tranquillity: they must have action; and they will make it if they cannot find it.",
    "Jane Eyre",
    "Charlotte Brontë",
  ],
  [
    "Whatever our souls are made of, his and mine are the same.",
    "Wuthering Heights",
    "Emily Brontë",
  ],
  [
    "Where you tend a rose, my lad, a thistle cannot grow.",
    "The Secret Garden",
    "Frances Hodgson Burnett",
  ],
  [
    "One of the strange things about living in the world is that it is only now and then one is quite sure one is going to live forever and ever and ever.",
    "The Secret Garden",
    "Frances Hodgson Burnett",
  ],
  [
    "Curiouser and curiouser!",
    "Alice's Adventures in Wonderland",
    "Lewis Carroll",
  ],
  [
    "It's no use going back to yesterday, because I was a different person then.",
    "Alice's Adventures in Wonderland",
    "Lewis Carroll",
  ],
  [
    "Alice was beginning to get very tired of sitting by her sister on the bank, and of having nothing to do: once or twice she had peeped into the book her sister was reading, but it had no pictures or conversations in it.",
    "Alice's Adventures in Wonderland",
    "Lewis Carroll",
  ],
  [
    "Begin at the beginning, and go on till you come to the end: then stop.",
    "Alice's Adventures in Wonderland",
    "Lewis Carroll",
  ],
  [
    "It takes all the running you can do, to keep in the same place.",
    "Through the Looking-Glass",
    "Lewis Carroll",
  ],
  [
    "Why, sometimes I've believed as many as six impossible things before breakfast.",
    "Through the Looking-Glass",
    "Lewis Carroll",
  ],
  [
    "It's a poor sort of memory that only works backwards.",
    "Through the Looking-Glass",
    "Lewis Carroll",
  ],
  [
    "If you want to get somewhere else, you must run at least twice as fast as that!",
    "Through the Looking-Glass",
    "Lewis Carroll",
  ],
  [
    "I will honour Christmas in my heart, and try to keep it all the year.",
    "A Christmas Carol",
    "Charles Dickens",
  ],
  [
    "There is nothing in the world so irresistibly contagious as laughter and good-humour.",
    "A Christmas Carol",
    "Charles Dickens",
  ],
  [
    "It was the best of times, it was the worst of times, it was the age of wisdom, it was the age of foolishness, it was the epoch of belief, it was the epoch of incredulity, it was the season of Light, it was the season of Darkness, it was the spring of hope, it was the winter of despair.",
    "A Tale of Two Cities",
    "Charles Dickens",
  ],
  [
    "A wonderful fact to reflect upon, that every human creature is constituted to be that profound secret and mystery to every other.",
    "A Tale of Two Cities",
    "Charles Dickens",
  ],
  [
    "It is a far, far better thing that I do, than I have ever done; it is a far, far better rest that I go to than I have ever known.",
    "A Tale of Two Cities",
    "Charles Dickens",
  ],
  [
    "Take nothing on its looks; take everything on evidence. There's no better rule.",
    "Great Expectations",
    "Charles Dickens",
  ],
  [
    "Heaven knows we need never be ashamed of our tears, for they are rain upon the blinding dust of earth, overlying our hard hearts.",
    "Great Expectations",
    "Charles Dickens",
  ],
  [
    "It was one of those March days when the sun shines hot and the wind blows cold: when it is summer in the light, and winter in the shade.",
    "Great Expectations",
    "Charles Dickens",
  ],
  [
    "You see, but you do not observe. The distinction is clear.",
    "The Adventures of Sherlock Holmes",
    "Arthur Conan Doyle",
  ],
  [
    "It is a capital mistake to theorise before one has data. Insensibly one begins to twist facts to suit theories, instead of theories to suit facts.",
    "The Adventures of Sherlock Holmes",
    "Arthur Conan Doyle",
  ],
  [
    "There is nothing more deceptive than an obvious fact.",
    "The Adventures of Sherlock Holmes",
    "Arthur Conan Doyle",
  ],
  [
    "My name is Sherlock Holmes. It is my business to know what other people don't know.",
    "The Adventures of Sherlock Holmes",
    "Arthur Conan Doyle",
  ],
  [
    "It has long been an axiom of mine that the little things are infinitely the most important.",
    "The Adventures of Sherlock Holmes",
    "Arthur Conan Doyle",
  ],
  [
    "I never guess. It is a shocking habit, destructive to the logical faculty.",
    "The Sign of the Four",
    "Arthur Conan Doyle",
  ],
  [
    "The Mole had been working very hard all the morning, spring-cleaning his little home. First with brooms, then with dusters; then on ladders and steps and chairs, with a brush and a pail of whitewash; till he had dust in his throat and eyes, and splashes of whitewash all over his black fur, and an aching back and weary arms.",
    "The Wind in the Willows",
    "Kenneth Grahame",
  ],
  [
    "Believe me, my young friend, there is nothing, absolute nothing, half so much worth doing as simply messing about in boats.",
    "The Wind in the Willows",
    "Kenneth Grahame",
  ],
  [
    "Four score and seven years ago our fathers brought forth upon this continent, a new nation, conceived in Liberty, and dedicated to the proposition that all men are created equal.",
    "The Gettysburg Address",
    "Abraham Lincoln",
  ],
  [
    "He was mastered by the sheer surging of life, the tidal wave of being, the perfect joy of each separate muscle, joint, and sinew.",
    "The Call of the Wild",
    "Jack London",
  ],
  [
    "There is an ecstasy that marks the summit of life, and beyond which life cannot rise. And such is the paradox of living, this ecstasy comes when one is most alive, and it comes as a complete forgetfulness that one is alive.",
    "The Call of the Wild",
    "Jack London",
  ],
  [
    "I know not all that may be coming, but be it what it will, I'll go to it laughing.",
    "Moby-Dick",
    "Herman Melville",
  ],
  [
    "It is not down in any map; true places never are.",
    "Moby-Dick",
    "Herman Melville",
  ],
  [
    "Call me Ishmael. Some years ago, never mind how long precisely, having little or no money in my purse, and nothing particular to interest me on shore, I thought I would sail about a little and see the watery part of the world.",
    "Moby-Dick",
    "Herman Melville",
  ],
  [
    "As for me, I am tormented with an everlasting itch for things remote. I love to sail forbidden seas, and land on barbarous coasts.",
    "Moby-Dick",
    "Herman Melville",
  ],
  [
    "I'm so glad I live in a world where there are Octobers.",
    "Anne of Green Gables",
    "L. M. Montgomery",
  ],
  [
    "Isn't it nice to think that tomorrow is a new day with no mistakes in it yet?",
    "Anne of Green Gables",
    "L. M. Montgomery",
  ],
  [
    "Kindred spirits are not so scarce as I used to think. It's splendid to find out there are so many of them in the world.",
    "Anne of Green Gables",
    "L. M. Montgomery",
  ],
  [
    "Isn't it splendid to think of all the things there are to find out about? It just makes me feel glad to be alive. It's such an interesting world. It wouldn't be half so interesting if we knew all about everything, would it?",
    "Anne of Green Gables",
    "L. M. Montgomery",
  ],
  [
    "This above all: to thine own self be true.",
    "Hamlet",
    "William Shakespeare",
  ],
  ["Brevity is the soul of wit.", "Hamlet", "William Shakespeare"],
  [
    "There are more things in heaven and earth, Horatio, than are dreamt of in your philosophy.",
    "Hamlet",
    "William Shakespeare",
  ],
  [
    "Beware; for I am fearless, and therefore powerful.",
    "Frankenstein",
    "Mary Shelley",
  ],
  [
    "Nothing is so painful to the human mind as a great and sudden change.",
    "Frankenstein",
    "Mary Shelley",
  ],
  [
    "Nothing contributes so much to tranquillise the mind as a steady purpose, a point on which the soul may fix its intellectual eye.",
    "Frankenstein",
    "Mary Shelley",
  ],
  [
    "It was on a dreary night of November that I beheld the accomplishment of my toils.",
    "Frankenstein",
    "Mary Shelley",
  ],
  [
    "You start a question, and it's like starting a stone. You sit quietly on the top of a hill; and away the stone goes, starting others.",
    "Strange Case of Dr Jekyll and Mr Hyde",
    "Robert Louis Stevenson",
  ],
  [
    "Fifteen men on the dead man's chest, yo-ho-ho, and a bottle of rum!",
    "Treasure Island",
    "Robert Louis Stevenson",
  ],
  [
    "Listen to them, the children of the night. What music they make!",
    "Dracula",
    "Bram Stoker",
  ],
  ["We learn from failure, not from success!", "Dracula", "Bram Stoker"],
  [
    "No man knows till he has suffered from the night how sweet and how dear to his heart and eye the morning can be.",
    "Dracula",
    "Bram Stoker",
  ],
  [
    "The mass of men lead lives of quiet desperation.",
    "Walden",
    "Henry David Thoreau",
  ],
  ["Our life is frittered away by detail.", "Walden", "Henry David Thoreau"],
  [
    "Time is but the stream I go a-fishing in.",
    "Walden",
    "Henry David Thoreau",
  ],
  [
    "I went to the woods because I wished to live deliberately, to front only the essential facts of life, and see if I could not learn what it had to teach, and not, when I came to die, discover that I had not lived.",
    "Walden",
    "Henry David Thoreau",
  ],
  [
    "If a man does not keep pace with his companions, perhaps it is because he hears a different drummer. Let him step to the music which he hears, however measured or far away.",
    "Walden",
    "Henry David Thoreau",
  ],
  [
    "If you have built castles in the air, your work need not be lost; that is where they should be. Now put the foundations under them.",
    "Walden",
    "Henry David Thoreau",
  ],
  [
    "You feel mighty free and easy and comfortable on a raft.",
    "Adventures of Huckleberry Finn",
    "Mark Twain",
  ],
  [
    "It's lovely to live on a raft. We had the sky up there, all speckled with stars, and we used to lay on our backs and look up at them, and discuss about whether they was made or only just happened.",
    "Adventures of Huckleberry Finn",
    "Mark Twain",
  ],
  [
    "He had discovered a great law of human action, without knowing it, namely, that in order to make a man or a boy covet a thing, it is only necessary to make the thing difficult to attain.",
    "The Adventures of Tom Sawyer",
    "Mark Twain",
  ],
  [
    "It is a law of nature we overlook, that intellectual versatility is the compensation for change, danger, and trouble.",
    "The Time Machine",
    "H. G. Wells",
  ],
  [
    "There is no intelligence where there is no change and no need of change.",
    "The Time Machine",
    "H. G. Wells",
  ],
  [
    "No one would have believed in the last years of the nineteenth century that this world was being watched keenly and closely by intelligences greater than man's and yet as mortal as his own.",
    "The War of the Worlds",
    "H. G. Wells",
  ],
  [
    "The only way to get rid of a temptation is to yield to it.",
    "The Picture of Dorian Gray",
    "Oscar Wilde",
  ],
  [
    "Nowadays people know the price of everything and the value of nothing.",
    "The Picture of Dorian Gray",
    "Oscar Wilde",
  ],
  [
    "The studio was filled with the rich odour of roses, and when the light summer wind stirred amidst the trees of the garden, there came through the open door the heavy scent of the lilac, or the more delicate perfume of the pink-flowering thorn.",
    "The Picture of Dorian Gray",
    "Oscar Wilde",
  ],
  [
    "There is only one thing in the world worse than being talked about, and that is not being talked about.",
    "The Picture of Dorian Gray",
    "Oscar Wilde",
  ],
];

export const QUOTE_LENGTHS = ["short", "medium", "long"];

function lengthOf(text) {
  const words = text.split(" ").length;
  return words < 14 ? "short" : words < 29 ? "medium" : "long";
}

const POOLS = Object.fromEntries(
  QUOTE_LENGTHS.map((length) => [
    length,
    QUOTES.filter(([text]) => lengthOf(text) === length),
  ]),
);

// Each visit starts at its own place in the list, and every quote of a length
// comes up once before any repeats.
export function quoteAt(length, turn) {
  const pool = POOLS[length];
  // A step that shares no factor with the pool size reaches every quote.
  let step = Math.max(1, Math.floor(pool.length * 0.38));
  while (gcd(step, pool.length) !== 1) step += 1;
  const [text, source, author] = pool[(turn * step) % pool.length];
  return { text, source, author };
}

function gcd(a, b) {
  return b ? gcd(b, a % b) : a;
}
