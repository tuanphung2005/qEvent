import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/features/auth/auth-context";
import {
  useAnswerGame,
  useCreateQuestion,
  useGameDetail,
  useGameLeaderboard,
  usePolls,
  useQuestions,
  useSessionGame,
  useToggleVote,
  useVotePoll,
} from "@/features/engagement/api";
import type { GameQuestion } from "@/features/engagement/types";
import { toApiError } from "@/lib/api/errors";
import { useEventContext } from "@/lib/event-context";
import { routes } from "@/lib/routes";
import {
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  Clock3,
  MessageCircle,
  ThumbsUp,
  Trophy,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";

type Tab = "qa" | "polls" | "quiz";

function pollPercent(votes: number, total: number): number {
  return total <= 0 ? 0 : Math.round((votes / total) * 100);
}

function secondsLeft(question: GameQuestion | undefined): number {
  if (!question?.questionStartedAt || !question.timeLimitSec) return 0;
  const started = Date.parse(question.questionStartedAt);
  if (Number.isNaN(started)) return 0;
  return Math.max(0, Math.ceil(question.timeLimitSec - (Date.now() - started) / 1000));
}

function QaPanel({ sessionId }: { sessionId: string }) {
  const { user } = useAuth();
  const questions = useQuestions(sessionId, 5_000);
  const create = useCreateQuestion(sessionId);
  const vote = useToggleVote(sessionId);
  const [draft, setDraft] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);

  const submit = () => {
    const content = draft.trim();
    if (!content) return;
    setActionError(null);
    create.mutate(
      { content },
      {
        onSuccess: () => setDraft(""),
        onError: (error) => setActionError(toApiError(error).message),
      },
    );
  };

  const rows = (questions.data?.questions ?? []) as Array<{
    id: string;
    content: string;
    upvotes: number;
    votedUserIds?: string[];
  }>;

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardContent className="flex flex-col gap-2 p-4">
          <Field>
            <FieldLabel htmlFor="question">Gửi câu hỏi cho diễn giả</FieldLabel>
            <div className="flex gap-2">
              <Input
                id="question"
                value={draft}
                maxLength={500}
                placeholder="Câu hỏi của bạn"
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") submit();
                }}
              />
              <Button disabled={!draft.trim() || create.isPending} onClick={submit}>
                Gửi
              </Button>
            </div>
          </Field>
          {actionError ? <p className="text-sm text-destructive">{actionError}</p> : null}
        </CardContent>
      </Card>

      {questions.isError ? (
        <Alert variant="destructive">
          <AlertTitle>Không mở được hỏi đáp</AlertTitle>
          <AlertDescription>{toApiError(questions.error).message}</AlertDescription>
        </Alert>
      ) : questions.isLoading ? (
        <Skeleton className="h-32 rounded-card" />
      ) : rows.length === 0 ? (
        <Card>
          <Empty className="p-8">
            <EmptyHeader>
              <EmptyTitle>Chưa có câu hỏi</EmptyTitle>
              <EmptyDescription>Gửi câu hỏi đầu tiên cho diễn giả ở ô phía trên.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        </Card>
      ) : (
        <ul className="flex flex-col gap-2">
          {rows.map((question) => {
            const voted = question.votedUserIds?.includes(user?.id ?? "") ?? false;
            return (
              <li key={question.id}>
                <Card>
                  <CardContent className="flex flex-col gap-3 p-4">
                    <p className="text-sm text-foreground">{question.content}</p>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs text-muted-foreground">
                        {question.upvotes} lượt thích
                      </span>
                      <Button
                        variant={voted ? "default" : "secondary"}
                        size="sm"
                        className="h-8 gap-1.5"
                        disabled={vote.isPending}
                        onClick={() =>
                          vote.mutate(question.id, {
                            onError: (error) => setActionError(toApiError(error).message),
                          })
                        }
                      >
                        <ThumbsUp className="size-3.5" aria-hidden="true" />
                        {voted ? "Đã thích" : "Thích"}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function PollsPanel({ sessionId }: { sessionId: string }) {
  const polls = usePolls(sessionId, 5_000);
  const vote = useVotePoll(sessionId);
  const [actionError, setActionError] = useState<string | null>(null);

  if (polls.isError) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Không mở được bình chọn</AlertTitle>
        <AlertDescription>{toApiError(polls.error).message}</AlertDescription>
      </Alert>
    );
  }
  if (polls.isLoading) return <Skeleton className="h-48 rounded-card" />;

  const rows = (polls.data?.polls ?? []) as Array<{
    id: string;
    title: string;
    isActive: boolean;
    userVotedOptionId?: string | null;
    options: Array<{ id: string; content: string; voteCount: number }>;
  }>;

  if (rows.length === 0) {
    return (
      <Card>
        <Empty className="p-8">
          <EmptyHeader>
            <EmptyTitle>Chưa có bình chọn</EmptyTitle>
            <EmptyDescription>Chủ phòng chưa mở bình chọn nào trong phiên này.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {actionError ? <p className="text-sm text-destructive">{actionError}</p> : null}
      {rows.map((poll) => {
        const total = poll.options.reduce((sum, option) => sum + option.voteCount, 0);
        return (
          <Card key={poll.id}>
            <CardHeader className="flex flex-row items-center justify-between gap-3 pb-2">
              <CardTitle className="text-title">{poll.title}</CardTitle>
              <Badge variant="secondary">{poll.isActive ? "Đang mở" : "Đã đóng"}</Badge>
            </CardHeader>
            <CardContent className="flex flex-col gap-2 p-4 pt-0">
              {poll.options.map((option) => {
                const selected = poll.userVotedOptionId === option.id;
                const percent = pollPercent(option.voteCount, total);
                return (
                  <Button
                    key={option.id}
                    variant="secondary"
                    disabled={!poll.isActive || vote.isPending}
                    onClick={() =>
                      vote.mutate(
                        { pollId: poll.id, optionId: option.id },
                        { onError: (error) => setActionError(toApiError(error).message) },
                      )
                    }
                    className={[
                      "relative h-11 justify-between overflow-hidden px-3 text-left",
                      selected ? "bg-primary/10 text-primary" : "text-foreground",
                      !poll.isActive ? "opacity-70" : "",
                    ].join(" ")}
                  >
                    <span
                      className="absolute inset-y-0 left-0 bg-primary/10"
                      style={{ width: `${percent}%` }}
                      aria-hidden="true"
                    />
                    <span className="relative flex items-center gap-2">
                      {selected ? (
                        <CheckCircle2 className="size-4" aria-hidden="true" />
                      ) : (
                        <BarChart3 className="size-4 text-muted-foreground" aria-hidden="true" />
                      )}
                      {option.content}
                    </span>
                    <span className="relative text-xs text-muted-foreground">
                      {option.voteCount} · {percent}%
                    </span>
                  </Button>
                );
              })}
              <p className="text-xs text-muted-foreground">{total} lượt bình chọn</p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

function QuizPanel({ sessionId }: { sessionId: string }) {
  const { user } = useAuth();
  const summary = useSessionGame(sessionId, 5_000);
  const gameId = summary.data?.game?.id;
  const detail = useGameDetail(gameId, 3_000);
  const answer = useAnswerGame(sessionId, gameId);
  const leaderboard = useGameLeaderboard(gameId, 5_000);
  const [selected, setSelected] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [left, setLeft] = useState(0);
  const game = detail.data?.game;
  const question = game?.currentQuestion as GameQuestion | undefined;
  const revealed = game?.status === "ROUND_REVEALED";

  useEffect(() => {
    const update = () => setLeft(secondsLeft(question));
    update();
    const timer = window.setInterval(update, 1_000);
    return () => window.clearInterval(timer);
  }, [question]);

  if (summary.isError) {
    const error = toApiError(summary.error);
    if (error.code === "GAME_NOT_FOUND") {
      return (
        <Card>
          <Empty className="p-8">
            <EmptyHeader>
              <EmptyTitle>Phiên này chưa có quiz</EmptyTitle>
              <EmptyDescription>Host chưa tạo trò chơi cho phiên này.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        </Card>
      );
    }
    return (
      <Alert variant="destructive">
        <AlertTitle>Không tải được quiz</AlertTitle>
        <AlertDescription>{error.message}</AlertDescription>
      </Alert>
    );
  }
  if (summary.isLoading || detail.isLoading) return <Skeleton className="h-56 rounded-card" />;

  if (!game) {
    return (
      <Card>
        <Empty className="p-8">
          <EmptyHeader>
            <EmptyTitle>Quiz chưa bắt đầu</EmptyTitle>
            <EmptyDescription>Chờ host mở câu hỏi đầu tiên.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <Badge variant="secondary">
          {game.status === "WAITING"
            ? "Chờ bắt đầu"
            : game.status === "QUESTION_ACTIVE"
              ? "Đang hỏi"
              : game.status === "ROUND_REVEALED"
                ? "Đã công bố"
                : "Kết thúc"}
        </Badge>
        {game.status === "QUESTION_ACTIVE" ? (
          <span className="flex items-center gap-1 text-sm text-muted-foreground">
            <Clock3 className="size-4" aria-hidden="true" />
            {left} giây
          </span>
        ) : null}
      </div>

      {actionError ? <p className="text-sm text-destructive">{actionError}</p> : null}

      {question ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-title">{question.content}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 p-4 pt-0">
            {question.options.map((option, index) => {
              const isSelected = selected === index;
              const isCorrect = revealed && question.correctOption === index;
              const isWrong = revealed && isSelected && question.correctOption !== index;
              return (
                <Button
                  key={`${question.id}-${index}`}
                  variant="secondary"
                  disabled={game.status !== "QUESTION_ACTIVE" || answer.isPending}
                  onClick={() => {
                    setSelected(index);
                    setActionError(null);
                    answer.mutate(
                      { questionId: question.id, selectedOption: index },
                      {
                        onError: (error) => setActionError(toApiError(error).message),
                      },
                    );
                  }}
                  className={[
                    "min-h-11 justify-start gap-2 px-3 text-left",
                    isCorrect
                      ? "bg-success/15 text-foreground"
                      : isSelected
                        ? "bg-primary/10 text-primary"
                        : "text-foreground",
                    game.status !== "QUESTION_ACTIVE" ? "opacity-80" : "",
                  ].join(" ")}
                >
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-card text-xs font-semibold">
                    {String.fromCharCode(65 + index)}
                  </span>
                  <span className="flex-1">{option}</span>
                  {isCorrect ? (
                    <span className="flex items-center gap-1 text-xs font-medium text-success">
                      <CheckCircle2 className="size-4" aria-hidden="true" />
                      Đúng
                    </span>
                  ) : null}
                  {isWrong ? (
                    <span className="text-xs font-medium text-destructive">Sai</span>
                  ) : null}
                </Button>
              );
            })}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <Empty className="p-8">
            <EmptyHeader>
              <EmptyTitle>
                {game.status === "FINISHED" ? "Quiz đã kết thúc" : "Chờ câu hỏi"}
              </EmptyTitle>
              <EmptyDescription>
                {game.status === "FINISHED"
                  ? "Xem bảng xếp hạng bên dưới."
                  : "Câu hỏi sẽ xuất hiện khi host bắt đầu vòng tiếp theo."}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        </Card>
      )}

      {game.status === "FINISHED" || revealed ? (
        <Card>
          <CardHeader className="flex flex-row items-center gap-2">
            <Trophy className="size-4 text-warning" aria-hidden="true" />
            <CardTitle className="text-title">Bảng xếp hạng</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 p-4 pt-0">
            {(leaderboard.data?.leaderboard ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">Chưa có ai trả lời đúng.</p>
            ) : (
              leaderboard.data?.leaderboard?.map((entry) => (
                <div
                  key={entry.userId}
                  className="flex items-center gap-3 rounded-control bg-secondary px-3 py-2 text-sm"
                >
                  <span className="w-7 text-muted-foreground">#{entry.rank}</span>
                  <span className="flex-1 text-foreground">
                    {entry.userId === user?.id ? "Bạn" : `Người chơi #${entry.rank}`}
                  </span>
                  <span className="font-semibold text-foreground">{entry.totalScore} điểm</span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

/** The leaderboard row needs the current user id without prop-drilling through panels. */
export function MyLiveSessionPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const [params] = useSearchParams();
  const tab = (params.get("tab") ?? "qa") as Tab;
  const title = tab === "qa" ? "Hỏi đáp" : tab === "polls" ? "Bình chọn" : "Quiz";
  const { events, isLoading: eventsLoading } = useEventContext();
  const knownSession =
    !sessionId ||
    events.some((event) => event.sessions.some((session) => session.id === sessionId));

  if (!sessionId) {
    return (
      <Card>
        <Empty className="p-8">
          <EmptyHeader>
            <EmptyTitle>Thiếu phiên live</EmptyTitle>
            <EmptyDescription>Mở lại từ danh sách phiên đang diễn ra.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      </Card>
    );
  }

  if (!eventsLoading && !knownSession) {
    return (
      <Card>
        <Empty className="p-8">
          <EmptyHeader>
            <EmptyTitle>Không tìm thấy phiên</EmptyTitle>
            <EmptyDescription>
              Phiên này không tồn tại hoặc đã kết thúc. Quay lại danh sách phiên đang diễn ra.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button asChild variant="secondary">
              <Link to={routes.myLive()}>Về danh sách phiên</Link>
            </Button>
          </EmptyContent>
        </Empty>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <Button asChild variant="ghost" size="icon" className="size-9">
          <Link to={routes.myLive()} aria-label="Quay lại">
            <ArrowLeft className="size-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-headline text-foreground">{title}</h1>
          <p className="text-sm text-muted-foreground">Phiên đang diễn ra</p>
        </div>
      </div>

      <nav
        aria-label="Hoạt động trong phiên"
        className="flex gap-1 rounded-control bg-secondary p-1"
      >
        {(
          [
            ["qa", "Hỏi đáp", MessageCircle],
            ["polls", "Bình chọn", BarChart3],
            ["quiz", "Quiz", Trophy],
          ] as const
        ).map(([value, label, Icon]) => (
          <Link
            key={value}
            to={routes.myLiveSession(sessionId, value)}
            aria-current={tab === value ? "page" : undefined}
            className={[
              "flex h-9 flex-1 items-center justify-center gap-1.5 rounded-control text-sm",
              tab === value
                ? "bg-card font-semibold text-foreground shadow-sm"
                : "text-muted-foreground",
            ].join(" ")}
          >
            <Icon className="size-4" aria-hidden="true" />
            {label}
          </Link>
        ))}
      </nav>

      {tab === "qa" ? <QaPanel sessionId={sessionId} /> : null}
      {tab === "polls" ? <PollsPanel sessionId={sessionId} /> : null}
      {tab === "quiz" ? <QuizPanel sessionId={sessionId} /> : null}
    </div>
  );
}
