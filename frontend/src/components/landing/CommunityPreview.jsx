import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Heart, MessageCircle, UsersRound } from 'lucide-react';
import {
  CUISINE_LABELS,
  DEMO_COMMUNITY_POSTS,
  DIFFICULTY_LABELS,
  getTotalTime
} from '../../data/demoRecipes';
import Reveal from './Reveal';

const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2';

const CommunityPreview = () => (
  <section id="community" aria-labelledby="community-heading" className="scroll-mt-20 bg-white py-20 sm:py-24">
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <Reveal className="mx-auto max-w-2xl text-center">
        <p className="text-sm font-bold uppercase tracking-widest text-orange-700">Community</p>
        <h2
          id="community-heading"
          className="mt-3 text-balance text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl"
        >
          Get inspired by what others are cooking
        </h2>
        <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
          Share your own creations, follow other home cooks and save recipes for later. The community feed lives
          behind a free account — here is a small taste of what you will find inside.
        </p>
      </Reveal>

      <ul className="mt-14 grid gap-6 md:grid-cols-3">
        {DEMO_COMMUNITY_POSTS.map((post) => {
          const recipe = post.recipe;
          return (
            <li key={post.id}>
              <Reveal className="h-full">
                <article className="flex h-full flex-col overflow-hidden rounded-3xl border border-orange-100 bg-white shadow-sm shadow-orange-900/5 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-orange-500/10">
                  <div className="flex items-center justify-between gap-2 border-b border-orange-50 bg-[#FFFBF5] px-5 py-3">
                    <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-orange-800 ring-1 ring-orange-100">
                      Community preview
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 ring-1 ring-orange-100">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      {post.timeAgo}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="text-base font-bold leading-snug text-slate-900">{recipe.name}</h3>

                    <div className="mt-3 flex items-center gap-2.5">
                      <span
                        className={`flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br ${post.avatarClass} text-[11px] font-bold text-white`}
                        aria-hidden="true"
                      >
                        {post.initials}
                      </span>
                      <span className="text-sm font-medium text-slate-700">{post.author}</span>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-medium">
                      <span className="rounded-full bg-orange-50 px-2.5 py-1 text-orange-800 ring-1 ring-orange-100">
                        {CUISINE_LABELS[recipe.cuisine_type] || recipe.cuisine_type}
                      </span>
                      <span className="rounded-full bg-slate-50 px-2.5 py-1 text-slate-600 ring-1 ring-slate-200">
                        {DIFFICULTY_LABELS[recipe.difficulty] || recipe.difficulty}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-50 px-2.5 py-1 text-slate-600 ring-1 ring-slate-200">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {getTotalTime(recipe)} min
                      </span>
                    </div>

                    <p className="mt-3 flex-1 text-sm leading-relaxed text-slate-600">{recipe.description}</p>

                    <div className="mt-4 flex items-center gap-5 border-t border-orange-50 pt-4 text-sm text-slate-500">
                      <span className="inline-flex items-center gap-1.5">
                        <Heart className="h-4 w-4 text-rose-500" aria-hidden="true" />
                        {post.likes}
                        <span className="sr-only"> likes</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MessageCircle className="h-4 w-4 text-orange-500" aria-hidden="true" />
                        {post.comments}
                        <span className="sr-only"> comments</span>
                      </span>
                    </div>
                  </div>
                </article>
              </Reveal>
            </li>
          );
        })}
      </ul>

      <Reveal className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <Link
          to="/login"
          className={`inline-flex items-center justify-center gap-2 rounded-xl bg-orange-700 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-orange-700/20 transition hover:bg-orange-800 active:scale-[0.98] ${focusRing}`}
        >
          <UsersRound className="h-4 w-4" aria-hidden="true" />
          Sign in to explore the community
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        <Link
          to="/signup"
          className={`inline-flex items-center justify-center gap-2 rounded-xl border border-orange-200 bg-white px-5 py-3 text-sm font-semibold text-orange-800 transition hover:bg-orange-50 active:scale-[0.98] ${focusRing}`}
        >
          Create free account
        </Link>
      </Reveal>
      <p className="mt-3 text-center text-xs text-slate-500">
        These are sample cards — real community posts, cooks and messages are available after you sign in.
      </p>
    </div>
  </section>
);

export default CommunityPreview;
