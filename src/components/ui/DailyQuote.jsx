import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';

const DailyQuote = () => {
  const [quote, setQuote] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isVisible, setIsVisible] = useState(true);

  const quotes = [
    // Psychology & Mental Health
    {
      text: "You have been assigned this mountain to show others it can be moved.",
      author: "Mel Robbins"
    },
    {
      text: "The mind is everything. What you think you become.",
      author: "Buddha"
    },
    {
      text: "Between stimulus and response there is a space. In that space is our power to choose our response.",
      author: "Viktor E. Frankl"
    },
    {
      text: "The curious paradox is that when I accept myself just as I am, then I can change.",
      author: "Carl Rogers"
    },
    {
      text: "You are not your thoughts. You are the observer of your thoughts.",
      author: "Eckhart Tolle"
    },
    {
      text: "The privilege of a lifetime is to become who you truly are.",
      author: "Carl Jung"
    },
    {
      text: "What we think, we become. What we feel, we attract. What we imagine, we create.",
      author: "Buddha"
    },
    {
      text: "The greatest discovery of my generation is that human beings can alter their lives by altering their attitudes.",
      author: "William James"
    },
    {
      text: "The mind is not a vessel to be filled, but a fire to be kindled.",
      author: "Plutarch"
    },
    {
      text: "We are what we repeatedly do. Excellence, then, is not an act, but a habit.",
      author: "Aristotle"
    },
    {
      text: "The only person you are destined to become is the person you decide to be.",
      author: "Ralph Waldo Emerson"
    },
    {
      text: "Your task is not to seek for love, but merely to seek and find all the barriers within yourself that you have built against it.",
      author: "Rumi"
    },
    {
      text: "The good life is a process, not a state of being. It is a direction, not a destination.",
      author: "Carl Rogers"
    },
    {
      text: "Until you make the unconscious conscious, it will direct your life and you will call it fate.",
      author: "Carl Jung"
    },
    {
      text: "The privilege of a lifetime is to become who you truly are.",
      author: "Carl Jung"
    },
    {
      text: "What lies behind us and what lies before us are tiny matters compared to what lies within us.",
      author: "Ralph Waldo Emerson"
    },
    {
      text: "The mind is everything. What you think you become.",
      author: "Buddha"
    },
    {
      text: "You have power over your mind - not outside events. Realize this, and you will find strength.",
      author: "Marcus Aurelius"
    },
    {
      text: "The only way to deal with an unfree world is to become so absolutely free that your very existence is an act of rebellion.",
      author: "Albert Camus"
    },
    {
      text: "The curious paradox is that when I accept myself just as I am, then I can change.",
      author: "Carl Rogers"
    },
    // Mindfulness & Awareness
    {
      text: "The present moment is the only time over which we have dominion.",
      author: "Thich Nhat Hanh"
    },
    {
      text: "Wherever you are, be there totally.",
      author: "Eckhart Tolle"
    },
    {
      text: "Peace comes from within. Do not seek it without.",
      author: "Buddha"
    },
    {
      text: "The mind that is not baffled is not employed. The impeded stream is the one that sings.",
      author: "Wendell Berry"
    },
    {
      text: "In the middle of difficulty lies opportunity.",
      author: "Albert Einstein"
    },
    {
      text: "The wound is the place where the Light enters you.",
      author: "Rumi"
    },
    {
      text: "You are the sky. Everything else is just weather.",
      author: "Pema Chödrön"
    },
    {
      text: "The quality of your life is the quality of your relationships.",
      author: "Anthony Robbins"
    },
    {
      text: "What we resist, persists.",
      author: "Carl Jung"
    },
    {
      text: "The only way out is through.",
      author: "Robert Frost"
    },
    // Growth & Transformation
    {
      text: "The cave you fear to enter holds the treasure you seek.",
      author: "Joseph Campbell"
    },
    {
      text: "Your life does not get better by chance, it gets better by change.",
      author: "Jim Rohn"
    },
    {
      text: "The only impossible journey is the one you never begin.",
      author: "Tony Robbins"
    },
    {
      text: "Everything you've ever wanted is on the other side of fear.",
      author: "George Addair"
    },
    {
      text: "The mind is a wonderful servant, but a terrible master.",
      author: "Robin Sharma"
    },
    {
      text: "You are never too old to set another goal or to dream a new dream.",
      author: "C.S. Lewis"
    },
    {
      text: "The greatest glory in living lies not in never falling, but in rising every time we fall.",
      author: "Nelson Mandela"
    },
    {
      text: "Life is 10% what happens to you and 90% how you react to it.",
      author: "Charles R. Swindoll"
    },
    {
      text: "The way to get started is to quit talking and begin doing.",
      author: "Walt Disney"
    },
    {
      text: "Don't be afraid to give up the good to go for the great.",
      author: "John D. Rockefeller"
    },
    // Wisdom & Philosophy
    {
      text: "The unexamined life is not worth living.",
      author: "Socrates"
    },
    {
      text: "To be yourself in a world that is constantly trying to make you something else is the greatest accomplishment.",
      author: "Ralph Waldo Emerson"
    },
    {
      text: "Two things are infinite: the universe and human stupidity; and I'm not sure about the universe.",
      author: "Albert Einstein"
    },
    {
      text: "Be yourself; everyone else is already taken.",
      author: "Oscar Wilde"
    },
    {
      text: "A room without books is like a body without a soul.",
      author: "Cicero"
    },
    {
      text: "You only live once, but if you do it right, once is enough.",
      author: "Mae West"
    },
    {
      text: "In three words I can sum up everything I've learned about life: it goes on.",
      author: "Robert Frost"
    },
    {
      text: "The future belongs to those who believe in the beauty of their dreams.",
      author: "Eleanor Roosevelt"
    },
    {
      text: "It is during our darkest moments that we must focus to see the light.",
      author: "Aristotle"
    },
    {
      text: "Success is not final, failure is not fatal: it is the courage to continue that counts.",
      author: "Winston Churchill"
    }
  ];

  useEffect(() => {
    // Simulate loading delay
    const timer = setTimeout(() => {
      const randomQuote = quotes[Math.floor(Math.random() * quotes.length)];
      setQuote(randomQuote);
      setIsLoading(false);
    }, 1000);

    return () => clearTimeout(timer);
  }, []);

  const refreshQuote = () => {
    setIsLoading(true);
    setTimeout(() => {
      const randomQuote = quotes[Math.floor(Math.random() * quotes.length)];
      setQuote(randomQuote);
      setIsLoading(false);
    }, 500);
  };

  const toggleVisibility = () => {
    setIsVisible(!isVisible);
  };

  if (!isVisible) {
    return (
      <motion.button
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        onClick={toggleVisibility}
        className="fixed top-4 left-4 z-[9999] w-12 h-12 rounded-full bg-white/5 hover:bg-white/10 backdrop-blur-2xl border border-white/10 flex items-center justify-center transition-all duration-300 group shadow-[0_6px_28px_-6px_rgba(0,0,0,0.7)]"
      >
        <svg
          className="w-6 h-6 text-white group-hover:scale-110 transition-transform"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z"
          />
        </svg>
      </motion.button>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: -100 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -100 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
  className="fixed top-3 left-3 z-[9999] max-w-[18rem]"
    >
  <div className="bg-white/5 backdrop-blur-2xl border border-white/10 rounded-xl p-3 shadow-[0_4px_18px_-6px_rgba(0,0,0,0.65)]">
        {/* Header */}
  <div className="flex items-center justify-between mb-2.5">
          <div className="flex items-center gap-2">
            <svg
              className="w-4 h-4 text-white/75"
              fill="currentColor"
              viewBox="0 0 24 24"
            >
              <path d="M14,17H7V15H14M17,13H7V11H17M17,9H7V7H17M19,3H5C3.89,3 3,3.89 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V5C21,3.89 20.1,3 19,3Z" />
            </svg>
            <h3 className="text-white/65 text-[11px] font-medium tracking-wide">Daily Quote</h3>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={refreshQuote}
              disabled={isLoading}
              className="p-1 rounded-md hover:bg-white/10 transition-colors disabled:opacity-50"
              title="New quote"
            >
              <svg
                className={`w-3.5 h-3.5 text-white/50 ${isLoading ? 'animate-spin' : ''}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
            </button>
            <button
              onClick={toggleVisibility}
              className="p-1 rounded-md hover:bg-white/10 transition-colors"
              title="Hide quote"
            >
              <svg
                className="w-3.5 h-3.5 text-white/50"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
        </div>

        {/* Quote Content */}
        <AnimatePresence mode="wait">
          {isLoading ? (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center justify-center py-6"
            >
              <div className="animate-pulse flex flex-col gap-3 w-full">
                <div className="h-3.5 bg-white/20 rounded w-full"></div>
                <div className="h-3.5 bg-white/20 rounded w-2/3"></div>
                <div className="h-2.5 bg-white/15 rounded w-1/3 self-end mt-1.5"></div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="quote"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              <blockquote className="text-white/85 text-xs leading-snug mb-2.5 italic tracking-wide">
                "{quote?.text}"
              </blockquote>
              <cite className="text-white/40 text-[10px] not-italic tracking-wide">
                — {quote?.author}
              </cite>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};

export default DailyQuote;
