import crypto from "node:crypto";
import { createApp } from "../src/app";
import type { Deps } from "../src/deps";
import type { AdmissionClient, AccessVerification } from "../src/lib/admission-client";
import {
  SessionNotFoundError,
  type EventClient,
  type SessionAccessInfo,
} from "../src/lib/event-client";

export class FakeAdmissionClient implements AdmissionClient {
  private allowedUsers = new Set<string>();

  allow(userId: string, eventId = "") {
    this.allowedUsers.add(`${userId}:${eventId}`);
    this.allowedUsers.add(userId);
  }

  disallow(userId: string, eventId = "") {
    this.allowedUsers.delete(`${userId}:${eventId}`);
    this.allowedUsers.delete(userId);
  }

  async verifyAccess(userId: string, eventId: string): Promise<AccessVerification> {
    const has = this.allowedUsers.has(`${userId}:${eventId}`) || this.allowedUsers.has(userId);
    return {
      hasAccess: has,
      checkedIn: has,
      ticketId: has ? `ticket-${userId}` : null,
    };
  }
}

export class FakeEventClient implements EventClient {
  private sessions = new Map<string, SessionAccessInfo>();
  private failures = new Set<string>();
  private missing = new Set<string>();
  private hosts = new Map<string, Set<string>>();

  /** By default every session is live and maps to an event with the same id. */
  constructor() {}

  setSession(sessionId: string, eventId: string, isLive = true) {
    this.sessions.set(sessionId, { sessionId, eventId, isLive });
    this.failures.delete(sessionId);
    return this;
  }

  assignHost(sessionId: string, userId: string) {
    const users = this.hosts.get(sessionId) ?? new Set<string>();
    users.add(userId);
    this.hosts.set(sessionId, users);
    return this;
  }

  removeSession(sessionId: string) {
    this.sessions.delete(sessionId);
    return this;
  }

  failWith(sessionId: string) {
    this.failures.add(sessionId);
    return this;
  }

  markMissing(sessionId: string) {
    this.missing.add(sessionId);
    return this;
  }

  async getSession(sessionId: string, userId?: string): Promise<SessionAccessInfo> {
    if (this.missing.has(sessionId)) {
      throw new SessionNotFoundError(sessionId);
    }
    if (this.failures.has(sessionId)) {
      throw new Error("event service unreachable");
    }
    const hostAssigned = Boolean(userId && this.hosts.get(sessionId)?.has(userId));
    const configured = this.sessions.get(sessionId);
    if (configured) return { ...configured, hostAssigned };
    return { sessionId, eventId: sessionId, isLive: true, hostAssigned };
  }
}

export class InMemoryPrisma {
  qAQuestions: any[] = [];
  qAVotes: any[] = [];
  polls: any[] = [];
  pollOptions: any[] = [];
  pollVotes: any[] = [];
  quizGames: any[] = [];
  quizQuestions: any[] = [];
  quizAnswers: any[] = [];

  async $queryRaw() {
    return [{ 1: 1 }];
  }

  async $transaction(fn: (tx: any) => Promise<any>) {
    return fn(this);
  }

  async $disconnect() {}

  /** Shared include resolver so soft-deleted questions never leak into play. */
  questionsOf(gameId: string, where?: any) {
    let list = this.quizQuestions.filter((q) => q.gameId === gameId);
    if (where?.deletedAt === null) list = list.filter((q) => !q.deletedAt);
    if (where?.deletedAt?.not === null) list = list.filter((q) => q.deletedAt);
    if (where?.deletedAt?.not !== undefined) list = list.filter((q) => Boolean(q.deletedAt));
    return list.sort((a, b) => a.orderNum - b.orderNum).map((q) => ({ ...q }));
  }

  qAQuestion = {
    findMany: async (args: any = {}) => {
      let list = this.qAQuestions;
      if (args.where?.sessionId) {
        list = list.filter((q) => q.sessionId === args.where.sessionId);
      }
      if (args.where?.deletedAt === null) list = list.filter((q) => !q.deletedAt);
      if (args.where?.deletedAt?.not !== undefined) list = list.filter((q) => Boolean(q.deletedAt));
      return list.map((q) => {
        const votes = this.qAVotes.filter((v) => v.questionId === q.id);
        return { ...q, votes };
      });
    },
    findUnique: async (args: any) => {
      const q = this.qAQuestions.find((item) => item.id === args.where.id);
      return q ? { ...q } : null;
    },
    create: async (args: any) => {
      const item = {
        id: crypto.randomUUID(),
        sessionId: args.data.sessionId,
        userId: args.data.userId,
        content: args.data.content,
        upvotes: args.data.upvotes ?? 0,
        createdAt: new Date(),
        deletedAt: null,
      };
      this.qAQuestions.push(item);
      return { ...item };
    },
    update: async (args: any) => {
      const item = this.qAQuestions.find((q) => q.id === args.where.id);
      if (!item) throw new Error("Question not found");
      if (args.data.upvotes?.increment) item.upvotes += args.data.upvotes.increment;
      if (args.data.upvotes?.decrement) item.upvotes -= args.data.upvotes.decrement;
      if (args.data.content !== undefined) item.content = args.data.content;
      if (args.data.deletedAt !== undefined) item.deletedAt = args.data.deletedAt;
      return { ...item };
    },
    delete: async (args: any) => {
      const idx = this.qAQuestions.findIndex((q) => q.id === args.where.id);
      if (idx < 0) throw new Error("Question not found");
      const item = this.qAQuestions.splice(idx, 1)[0];
      this.qAVotes = this.qAVotes.filter((vote) => vote.questionId !== item.id);
      return { ...item };
    },
    deleteMany: async () => {
      const count = this.qAQuestions.length;
      this.qAQuestions = [];
      return { count };
    },
  };

  qAVote = {
    findUnique: async (args: any) => {
      const target = args.where.questionId_userId;
      const v = this.qAVotes.find(
        (item) => item.questionId === target.questionId && item.userId === target.userId
      );
      return v ? { ...v } : null;
    },
    create: async (args: any) => {
      const item = {
        id: crypto.randomUUID(),
        questionId: args.data.questionId,
        userId: args.data.userId,
      };
      this.qAVotes.push(item);
      return { ...item };
    },
    delete: async (args: any) => {
      const idx = this.qAVotes.findIndex((v) => v.id === args.where.id);
      if (idx >= 0) {
        const item = this.qAVotes.splice(idx, 1)[0];
        return { ...item };
      }
      return null;
    },
    deleteMany: async () => {
      const count = this.qAVotes.length;
      this.qAVotes = [];
      return { count };
    },
  };

  poll = {
    findMany: async (args: any = {}) => {
      let list = this.polls;
      if (args.where?.sessionId) {
        list = list.filter((p) => p.sessionId === args.where.sessionId);
      }
      if (args.where?.deletedAt === null) list = list.filter((p) => !p.deletedAt);
      if (args.where?.deletedAt?.not !== undefined) list = list.filter((p) => Boolean(p.deletedAt));
      return list.map((p) => {
        const options = this.pollOptions
          .filter((o) => o.pollId === p.id)
          .sort((a, b) => (a.orderNum ?? 0) - (b.orderNum ?? 0))
          .map((opt) => {
            const votes = this.pollVotes.filter((v) => v.optionId === opt.id);
            return {
              ...opt,
              votes: args.include?.options?.include?.votes
                ? votes.filter((v) =>
                    args.include.options.include.votes.where?.userId
                      ? v.userId === args.include.options.include.votes.where.userId
                      : true
                  )
                : [],
            };
          });
        return { ...p, options };
      });
    },
    findUnique: async (args: any) => {
      const p = this.polls.find((item) => item.id === args.where.id);
      if (!p) return null;
      const options = this.pollOptions
        .filter((o) => o.pollId === p.id)
        .sort((a, b) => (a.orderNum ?? 0) - (b.orderNum ?? 0));
      return { ...p, options };
    },
    create: async (args: any) => {
      const pollId = crypto.randomUUID();
      const poll = {
        id: pollId,
        sessionId: args.data.sessionId,
        title: args.data.title,
        isActive: args.data.isActive ?? true,
        createdAt: new Date(),
        deletedAt: null,
      };
      this.polls.push(poll);

      const createdOptions: any[] = [];
      if (args.data.options?.create) {
        for (const opt of args.data.options.create) {
          const optItem = {
            id: crypto.randomUUID(),
            pollId,
            content: opt.content,
            voteCount: opt.voteCount ?? 0,
            orderNum: opt.orderNum ?? 0,
          };
          this.pollOptions.push(optItem);
          createdOptions.push(optItem);
        }
      }

      return { ...poll, options: createdOptions };
    },
    update: async (args: any) => {
      const poll = this.polls.find((item) => item.id === args.where.id);
      if (!poll) throw new Error("Poll not found");
      Object.assign(poll, args.data);
      const options = this.pollOptions.filter((option) => option.pollId === poll.id);
      return { ...poll, options };
    },
    deleteMany: async () => {
      const count = this.polls.length;
      this.polls = [];
      return { count };
    },
    delete: async (args: any) => {
      const idx = this.polls.findIndex((item) => item.id === args.where.id);
      if (idx < 0) throw new Error("Poll not found");
      const [removed] = this.polls.splice(idx, 1);
      this.pollOptions = this.pollOptions.filter((option) => option.pollId !== removed.id);
      return { ...removed };
    },
  };

  pollOption = {
    create: async (args: any) => {
      const item = {
        id: crypto.randomUUID(),
        pollId: args.data.pollId,
        content: args.data.content,
        voteCount: args.data.voteCount ?? 0,
      };
      this.pollOptions.push(item);
      return { ...item };
    },
    update: async (args: any) => {
      const opt = this.pollOptions.find((o) => o.id === args.where.id);
      if (!opt) throw new Error("Option not found");
      if (args.data.voteCount?.increment) opt.voteCount += args.data.voteCount.increment;
      if (args.data.voteCount?.decrement) opt.voteCount -= args.data.voteCount.decrement;
      return { ...opt };
    },
    deleteMany: async () => {
      const count = this.pollOptions.length;
      this.pollOptions = [];
      return { count };
    },
  };

  pollVote = {
    findFirst: async (args: any) => {
      let list = this.pollVotes;
      if (args.where?.userId) {
        list = list.filter((v) => v.userId === args.where.userId);
      }
      if (args.where?.option?.pollId) {
        list = list.filter((v) => {
          const opt = this.pollOptions.find((o) => o.id === v.optionId);
          return opt && opt.pollId === args.where.option.pollId;
        });
      }
      return list[0] ? { ...list[0] } : null;
    },
    create: async (args: any) => {
      const item = {
        id: crypto.randomUUID(),
        optionId: args.data.optionId,
        userId: args.data.userId,
      };
      this.pollVotes.push(item);
      return { ...item };
    },
    delete: async (args: any) => {
      const idx = this.pollVotes.findIndex((v) => v.id === args.where.id);
      if (idx >= 0) {
        const item = this.pollVotes.splice(idx, 1)[0];
        return { ...item };
      }
      return null;
    },
    deleteMany: async () => {
      const count = this.pollVotes.length;
      this.pollVotes = [];
      return { count };
    },
  };

  quizGame = {
    findUnique: async (args: any) => {
      let g = null;
      if (args.where.id) g = this.quizGames.find((item) => item.id === args.where.id);
      if (args.where.sessionId) g = this.quizGames.find((item) => item.sessionId === args.where.sessionId);
      if (!g) return null;

      return { ...g, questions: this.questionsOf(g.id, args.include?.questions?.where) };
    },
    findUniqueOrThrow: async (args: any) => {
      const g = await this.quizGame.findUnique(args);
      if (!g) throw new Error("QuizGame not found");
      return g;
    },
    findMany: async (args: any = {}) => {
      let list = this.quizGames;
      if (args.where?.sessionId) {
        list = list.filter((g) => g.sessionId === args.where.sessionId);
      }
      return list.map((g) => {
        return { ...g, questions: this.questionsOf(g.id) };
      });
    },
    create: async (args: any) => {
      const item = {
        id: crypto.randomUUID(),
        sessionId: args.data.sessionId,
        status: args.data.status ?? "WAITING",
        currentQuestionIndex: args.data.currentQuestionIndex ?? 0,
        displayMode: args.data.displayMode ?? "FULL",
      };
      this.quizGames.push(item);
      return { ...item, questions: [] };
    },
    update: async (args: any) => {
      const g = this.quizGames.find((item) => item.id === args.where.id);
      if (!g) throw new Error("Game not found");
      Object.assign(g, args.data);
      return { ...g };
    },
    updateMany: async (args: any) => {
      let count = 0;
      for (const g of this.quizGames) {
        let match = true;
        if (args.where.id && g.id !== args.where.id) match = false;
        if (args.where.status) {
          if (typeof args.where.status === "string" && g.status !== args.where.status) match = false;
          if (Array.isArray(args.where.status?.in) && !args.where.status.in.includes(g.status)) match = false;
        }
        if (args.where.currentQuestionIndex !== undefined && g.currentQuestionIndex !== args.where.currentQuestionIndex) {
          match = false;
        }

        if (match) {
          Object.assign(g, args.data);
          count++;
        }
      }
      return { count };
    },
    deleteMany: async () => {
      const count = this.quizGames.length;
      this.quizGames = [];
      return { count };
    },
    delete: async (args: any) => {
      const idx = this.quizGames.findIndex((item) => item.id === args.where.id);
      if (idx < 0) throw new Error("Game not found");
      const [removed] = this.quizGames.splice(idx, 1);
      this.quizQuestions = this.quizQuestions.filter((q) => q.gameId !== removed.id);
      return { ...removed };
    },
  };

  quizQuestion = {
    findFirst: async (args: any) => {
      let list = this.quizQuestions;
      if (args.where?.id) list = list.filter((q) => q.id === args.where.id);
      if (args.where?.gameId) list = list.filter((q) => q.gameId === args.where.gameId);
      if (args.where?.orderNum !== undefined) list = list.filter((q) => q.orderNum === args.where.orderNum);
      if (args.where?.deletedAt === null) list = list.filter((q) => !q.deletedAt);
      if (args.where?.deletedAt?.not === null) list = list.filter((q) => q.deletedAt);
      if (args.where?.deletedAt?.not !== undefined) list = list.filter((q) => Boolean(q.deletedAt));
      return list[0] ? { ...list[0] } : null;
    },
    findMany: async (args: any = {}) => {
      let list = this.quizQuestions;
      if (args.where?.gameId) list = list.filter((q) => q.gameId === args.where.gameId);
      if (args.where?.deletedAt === null) list = list.filter((q) => !q.deletedAt);
      if (args.where?.deletedAt?.not !== undefined) list = list.filter((q) => Boolean(q.deletedAt));
      return list
        .sort((a, b) => a.orderNum - b.orderNum)
        .map((q) => ({ ...q }));
    },
    aggregate: async (args: any) => {
      const questions = this.quizQuestions.filter((q) => q.gameId === args.where.gameId);
      if (questions.length === 0) return { _max: { orderNum: null } };
      const maxOrder = Math.max(...questions.map((q) => q.orderNum));
      return { _max: { orderNum: maxOrder } };
    },
    create: async (args: any) => {
      const item = {
        id: crypto.randomUUID(),
        gameId: args.data.gameId,
        orderNum: args.data.orderNum,
        content: args.data.content,
        options: args.data.options,
        correctOption: args.data.correctOption,
        timeLimitSec: args.data.timeLimitSec ?? 30,
        questionStartedAt: args.data.questionStartedAt ?? null,
        deletedAt: null,
      };
      this.quizQuestions.push(item);
      return { ...item };
    },
    update: async (args: any) => {
      const q = this.quizQuestions.find((item) => item.id === args.where.id);
      if (!q) throw new Error("Question not found");
      Object.assign(q, args.data);
      return { ...q };
    },
    updateMany: async (args: any) => {
      const list = this.quizQuestions.filter((q) => !args.where.gameId || q.gameId === args.where.gameId);
      for (const q of list) Object.assign(q, args.data);
      return { count: list.length };
    },
    deleteMany: async () => {
      const count = this.quizQuestions.length;
      this.quizQuestions = [];
      return { count };
    },
    delete: async (args: any) => {
      const idx = this.quizQuestions.findIndex((item) => item.id === args.where.id);
      if (idx < 0) throw new Error("Question not found");
      const [removed] = this.quizQuestions.splice(idx, 1);
      return { ...removed };
    },
  };

  quizAnswer = {
    findUnique: async (args: any) => {
      const target = args.where.questionId_userId;
      const ans = this.quizAnswers.find(
        (a) => a.questionId === target.questionId && a.userId === target.userId
      );
      return ans ? { ...ans } : null;
    },
    findMany: async (args: any = {}) => {
      let list = this.quizAnswers;
      if (args.where?.question?.gameId) {
        const gameQuestionIds = this.quizQuestions
          .filter((q) => q.gameId === args.where.question.gameId)
          .map((q) => q.id);
        list = list.filter((a) => gameQuestionIds.includes(a.questionId));
      }
      return list.map((a) => ({ ...a }));
    },
    create: async (args: any) => {
      const item = {
        id: crypto.randomUUID(),
        questionId: args.data.questionId,
        userId: args.data.userId,
        selectedOption: args.data.selectedOption,
        responseTimeMs: args.data.responseTimeMs,
        score: args.data.score ?? 0,
        answeredAt: args.data.answeredAt ?? new Date(),
      };
      this.quizAnswers.push(item);
      return { ...item };
    },
    deleteMany: async (args: any = {}) => {
      const gameId = args.where?.question?.gameId;
      if (!gameId) {
        const count = this.quizAnswers.length;
        this.quizAnswers = [];
        return { count };
      }
      const questionIds = this.quizQuestions.filter((q) => q.gameId === gameId).map((q) => q.id);
      const before = this.quizAnswers.length;
      this.quizAnswers = this.quizAnswers.filter((a) => !questionIds.includes(a.questionId));
      return { count: before - this.quizAnswers.length };
    },
  };
}

export function makeTestApp(overrides: Partial<Deps> = {}) {
  const inMemoryPrisma = new InMemoryPrisma();
  const fakeAdmissionClient = new FakeAdmissionClient();

  const fakeEventClient = new FakeEventClient();

  const deps: Deps = {
    prisma: (overrides.prisma ?? (inMemoryPrisma as any)),
    admissionClient: overrides.admissionClient ?? fakeAdmissionClient,
    eventClient: overrides.eventClient ?? fakeEventClient,
    now: overrides.now ?? (() => new Date()),
    jwtSecret: overrides.jwtSecret ?? "test_jwt_secret_key_12345",
    internalToken: overrides.internalToken ?? "test_internal_token",
    ...overrides,
  };

  const { app } = createApp(deps);
  return { app, deps, fakeAdmissionClient, fakeEventClient, inMemoryPrisma };
}

type App = ReturnType<typeof makeTestApp>["app"];

export async function call(
  app: App,
  path: string,
  options: {
    method?: string;
    body?: unknown;
    token?: string;
    headers?: Record<string, string>;
  } = {}
): Promise<{ status: number; data: any; headers: Headers }> {
  const headers: Record<string, string> = { ...options.headers };
  if (options.body !== undefined) headers["content-type"] = "application/json";
  if (options.token) headers.authorization = `Bearer ${options.token}`;

  const response = await app.handle(
    new Request(`http://localhost${path}`, {
      method: options.method ?? "GET",
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    })
  );

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  return {
    status: response.status,
    data,
    headers: response.headers,
  };
}
