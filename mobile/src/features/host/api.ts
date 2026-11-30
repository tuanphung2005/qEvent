import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api, recordServerDate } from '@/api/client';
import { ApiError, unwrap } from '@/api/errors';
import type { components as EngagementComponents } from '@/api/generated/engagement';
import type { components as EventComponents } from '@/api/generated/event';

export type HostEvent = EventComponents['schemas']['Event'];
export type HostSession = EventComponents['schemas']['Session'];

export type HostQuestionsResponse = EngagementComponents['schemas']['QAQuestionListResponse'];
export type HostQuestion = EngagementComponents['schemas']['QAQuestion'];
export type DeletedHostQuestion = NonNullable<HostQuestionsResponse['deletedQuestions']>[number];

export type HostPollsResponse = EngagementComponents['schemas']['PollListResponse'];
export type HostPoll = EngagementComponents['schemas']['Poll'];
export type DeletedHostPoll = NonNullable<HostPollsResponse['deletedPolls']>[number];

export type HostGameResponse = EngagementComponents['schemas']['GameResponse'];
export type HostGame = EngagementComponents['schemas']['Game'];
export type HostGameQuestion = EngagementComponents['schemas']['GameQuestion'];
export type HostLeaderboardEntry = EngagementComponents['schemas']['LeaderboardEntry'];
export type AddGameQuestionInput = EngagementComponents['schemas']['AddQuestionRequest'];

export const hostKeys = {
  events: ['host', 'events'] as const,
  event: (eventId: string) => ['host', 'event', eventId] as const,
  questions: (sessionId: string) => ['host', 'questions', sessionId] as const,
  polls: (sessionId: string) => ['host', 'polls', sessionId] as const,
  game: (sessionId: string) => ['host', 'game', sessionId] as const,
  leaderboard: (gameId: string) => ['host', 'leaderboard', gameId] as const,
  leaderboards: ['host', 'leaderboard'] as const,
};

export function useHostEvents() {
  return useQuery({
    queryKey: hostKeys.events,
    queryFn: async () => {
      const result = await api.GET('/api/events');
      recordServerDate(result.response);
      return unwrap(result, 'Không tải được danh sách sự kiện.').events;
    },
    staleTime: 30_000,
  });
}

export function useHostQuestions(
  sessionId: string | undefined,
  refetchInterval: number | false = false
) {
  return useQuery({
    queryKey: hostKeys.questions(sessionId ?? 'none'),
    queryFn: async () => {
      if (!sessionId) throw new Error('Chưa chọn phiên.');
      const result = await api.GET('/api/sessions/{sessionId}/questions', {
        params: { path: { sessionId } },
      });
      recordServerDate(result.response);
      return unwrap(result, 'Không tải được danh sách câu hỏi.');
    },
    enabled: Boolean(sessionId),
    refetchInterval,
    staleTime: 5_000,
  });
}

export function useHostPolls(
  sessionId: string | undefined,
  refetchInterval: number | false = false
) {
  return useQuery({
    queryKey: hostKeys.polls(sessionId ?? 'none'),
    queryFn: async () => {
      if (!sessionId) throw new Error('Chưa chọn phiên.');
      const result = await api.GET('/api/sessions/{sessionId}/polls', {
        params: { path: { sessionId } },
      });
      recordServerDate(result.response);
      return unwrap(result, 'Không tải được danh sách bình chọn.');
    },
    enabled: Boolean(sessionId),
    refetchInterval,
    staleTime: 5_000,
  });
}

async function fetchHostGame(sessionId: string): Promise<HostGameResponse> {
  const result = await api.GET('/api/sessions/{sessionId}/game', {
    params: { path: { sessionId } },
  });
  recordServerDate(result.response);
  return unwrap(result, 'Không tải được quiz của phiên.');
}

export function useHostGame(
  sessionId: string | undefined,
  refetchInterval: number | false = false
) {
  return useQuery({
    queryKey: hostKeys.game(sessionId ?? 'none'),
    queryFn: async () => {
      if (!sessionId) throw new Error('Chưa chọn phiên.');
      try {
        return await fetchHostGame(sessionId);
      } catch (error) {
        // No game yet is an empty state, not a screen-level failure.
        if (error instanceof ApiError && error.code === 'GAME_NOT_FOUND') return null;
        throw error;
      }
    },
    enabled: Boolean(sessionId),
    retry: false,
    refetchInterval,
    staleTime: 5_000,
  });
}

export function useHostLeaderboard(
  gameId: string | undefined,
  refetchInterval: number | false = false
) {
  return useQuery({
    queryKey: hostKeys.leaderboard(gameId ?? 'none'),
    queryFn: async () => {
      if (!gameId) throw new Error('Chưa có quiz.');
      const result = await api.GET('/api/game/{gameId}/leaderboard', {
        params: { path: { gameId } },
      });
      recordServerDate(result.response);
      return unwrap(result, 'Không tải được bảng xếp hạng.').leaderboard;
    },
    enabled: Boolean(gameId),
    refetchInterval,
    staleTime: 5_000,
  });
}

export function useUpdateHostQuestion(sessionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ questionId, content }: { questionId: string; content: string }) => {
      const result = await api.PATCH('/api/questions/{questionId}', {
        params: { path: { questionId } },
        body: { content },
      });
      return unwrap(result, 'Không sửa được câu hỏi.');
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: hostKeys.questions(sessionId) });
    },
  });
}

export function useDeleteHostQuestion(sessionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (questionId: string) => {
      const result = await api.DELETE('/api/questions/{questionId}', {
        params: { path: { questionId } },
      });
      return unwrap(result, 'Không xoá được câu hỏi.');
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: hostKeys.questions(sessionId) });
    },
  });
}

export function useRestoreHostQuestion(sessionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (questionId: string) => {
      const result = await api.POST('/api/questions/{questionId}/restore', {
        params: { path: { questionId } },
      });
      return unwrap(result, 'Không khôi phục được câu hỏi.');
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: hostKeys.questions(sessionId) });
    },
  });
}

export function useCreateHostPoll(sessionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { title: string; options: string[] }) => {
      const result = await api.POST('/api/sessions/{sessionId}/polls', {
        params: { path: { sessionId } },
        body: input,
      });
      return unwrap(result, 'Không tạo được bình chọn.');
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: hostKeys.polls(sessionId) });
    },
  });
}

export function useUpdateHostPoll(sessionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      pollId,
      ...input
    }: { pollId: string; isActive?: boolean; title?: string; options?: string[] }) => {
      const result = await api.PATCH('/api/polls/{pollId}', {
        params: { path: { pollId } },
        body: input,
      });
      return unwrap(result, 'Không cập nhật được bình chọn.');
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: hostKeys.polls(sessionId) });
    },
  });
}

export function useDeleteHostPoll(sessionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (pollId: string) => {
      const result = await api.DELETE('/api/polls/{pollId}', {
        params: { path: { pollId } },
      });
      return unwrap(result, 'Không xoá được bình chọn.');
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: hostKeys.polls(sessionId) });
    },
  });
}

export function useRestoreHostPoll(sessionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (pollId: string) => {
      const result = await api.POST('/api/polls/{pollId}/restore', {
        params: { path: { pollId } },
      });
      return unwrap(result, 'Không khôi phục được bình chọn.');
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: hostKeys.polls(sessionId) });
    },
  });
}

function invalidateGame(queryClient: ReturnType<typeof useQueryClient>, sessionId: string) {
  void queryClient.invalidateQueries({ queryKey: hostKeys.game(sessionId) });
  void queryClient.invalidateQueries({ queryKey: hostKeys.leaderboards });
}

export function useCreateHostGame(sessionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const result = await api.POST('/api/sessions/{sessionId}/game', {
        params: { path: { sessionId } },
      });
      return unwrap(result, 'Không tạo được quiz.');
    },
    onSuccess: () => invalidateGame(queryClient, sessionId),
  });
}

export function useAddHostGameQuestion(sessionId: string, gameId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: AddGameQuestionInput) => {
      if (!gameId) throw new Error('Chưa có quiz.');
      const result = await api.POST('/api/game/{gameId}/question', {
        params: { path: { gameId } },
        body: input,
      });
      return unwrap(result, 'Không thêm được câu hỏi quiz.');
    },
    onSuccess: () => invalidateGame(queryClient, sessionId),
  });
}

export function useUpdateHostGameQuestion(sessionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      gameId,
      questionId,
      ...input
    }: { gameId: string; questionId: string } & Partial<AddGameQuestionInput>) => {
      const result = await api.PATCH('/api/game/{gameId}/question/{questionId}', {
        params: { path: { gameId, questionId } },
        body: input,
      });
      return unwrap(result, 'Không sửa được câu hỏi quiz.');
    },
    onSuccess: () => invalidateGame(queryClient, sessionId),
  });
}

export function useUpdateHostGameSettings(sessionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ gameId, displayMode }: { gameId: string; displayMode: 'FULL' | 'LETTERS' }) => {
      const result = await api.PATCH('/api/game/{gameId}/settings', {
        params: { path: { gameId } },
        body: { displayMode },
      });
      return unwrap(result, 'Không đổi được kiểu hiển thị.');
    },
    onSuccess: () => invalidateGame(queryClient, sessionId),
  });
}

export function useDeleteHostGameQuestion(sessionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ gameId, questionId }: { gameId: string; questionId: string }) => {
      const result = await api.DELETE('/api/game/{gameId}/question/{questionId}', {
        params: { path: { gameId, questionId } },
      });
      return unwrap(result, 'Không xoá được câu hỏi quiz.');
    },
    onSuccess: () => invalidateGame(queryClient, sessionId),
  });
}

export function useRestoreHostGameQuestion(sessionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ gameId, questionId }: { gameId: string; questionId: string }) => {
      const result = await api.POST('/api/game/{gameId}/question/{questionId}/restore', {
        params: { path: { gameId, questionId } },
      });
      return unwrap(result, 'Không khôi phục được câu hỏi quiz.');
    },
    onSuccess: () => invalidateGame(queryClient, sessionId),
  });
}

export function useStartHostGame(sessionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (gameId: string) => {
      const result = await api.POST('/api/game/{gameId}/start', {
        params: { path: { gameId } },
      });
      return unwrap(result, 'Không bắt đầu được quiz.');
    },
    onSuccess: () => invalidateGame(queryClient, sessionId),
  });
}

export function useRevealHostGameAnswer(sessionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (gameId: string) => {
      const result = await api.POST('/api/game/{gameId}/reveal', {
        params: { path: { gameId } },
      });
      return unwrap(result, 'Không công bố được đáp án.');
    },
    onSuccess: () => invalidateGame(queryClient, sessionId),
  });
}

export function useNextHostGameQuestion(sessionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (gameId: string) => {
      const result = await api.POST('/api/game/{gameId}/next', {
        params: { path: { gameId } },
      });
      return unwrap(result, 'Không chuyển được sang câu tiếp theo.');
    },
    onSuccess: () => invalidateGame(queryClient, sessionId),
  });
}

export function useEndHostGame(sessionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (gameId: string) => {
      const result = await api.POST('/api/game/{gameId}/end', {
        params: { path: { gameId } },
      });
      return unwrap(result, 'Không kết thúc được quiz.');
    },
    onSuccess: () => invalidateGame(queryClient, sessionId),
  });
}

export function useRestartHostGame(sessionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (gameId: string) => {
      const result = await api.POST('/api/game/{gameId}/restart', {
        params: { path: { gameId } },
      });
      return unwrap(result, 'Không chơi lại được quiz.');
    },
    onSuccess: () => invalidateGame(queryClient, sessionId),
  });
}
