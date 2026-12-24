import {
  CheckIcon,
  ChevronRightIcon,
  EyeIcon,
  PencilIcon,
  PlayIcon,
  PlusIcon,
  RadioIcon,
  RotateCcwIcon,
  SquareIcon,
  Trash2Icon,
  TrophyIcon,
} from 'lucide-react-native';
import { useState } from 'react';
import { Alert, View } from 'react-native';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { LoadingBlock } from '@/components/loading-state';
import { PanelHeader } from '@/components/panel-header';
import { StatusPill, type StatusTone } from '@/components/status-pill';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { optionLetter } from '@/features/engagement/lib';
import { cn } from '@/lib/utils';
import {
  useAddHostGameQuestion,
  useCreateHostGame,
  useDeleteHostGameQuestion,
  useEndHostGame,
  useHostGame,
  useHostLeaderboard,
  useNextHostGameQuestion,
  useRestartHostGame,
  useRestoreHostGameQuestion,
  useRevealHostGameAnswer,
  useStartHostGame,
  useUpdateHostGameQuestion,
  useUpdateHostGameSettings,
  type HostGameQuestion,
} from './api';
import { hostErrorText } from './lib';

const MIN_OPTIONS = 2;
const MAX_OPTIONS = 6;

const GAME_STATUS: Record<string, { label: string; tone: StatusTone }> = {
  WAITING: { label: 'Đang chuẩn bị', tone: 'neutral' },
  QUESTION_ACTIVE: { label: 'Đang trả lời', tone: 'warning' },
  ROUND_REVEALED: { label: 'Đã công bố đáp án', tone: 'success' },
  FINISHED: { label: 'Đã kết thúc', tone: 'neutral' },
};

export function QuizPanel({ sessionId }: { sessionId: string }) {
  const gameQuery = useHostGame(sessionId, 5_000);
  const game = gameQuery.data?.game ?? null;
  const deletedQuestions = gameQuery.data?.deletedQuestions ?? [];
  const leaderboardQuery = useHostLeaderboard(game?.id, 5_000);

  const createGame = useCreateHostGame(sessionId);
  const addQuestion = useAddHostGameQuestion(sessionId, game?.id);
  const deleteGameQuestion = useDeleteHostGameQuestion(sessionId);
  const restoreGameQuestion = useRestoreHostGameQuestion(sessionId);
  const startGame = useStartHostGame(sessionId);
  const revealAnswer = useRevealHostGameAnswer(sessionId);
  const nextQuestion = useNextHostGameQuestion(sessionId);
  const endGame = useEndHostGame(sessionId);
  const restartGame = useRestartHostGame(sessionId);
  const updateQuestion = useUpdateHostGameQuestion(sessionId);
  const updateSettings = useUpdateHostGameSettings(sessionId);

  const [formOpen, setFormOpen] = useState(false);
  const [content, setContent] = useState('');
  const [options, setOptions] = useState<string[]>(['', '']);
  const [correctIndex, setCorrectIndex] = useState(0);
  const [timeLimit, setTimeLimit] = useState('30');
  const [editingId, setEditingId] = useState<string | null>(null);

  const questions = game?.questions ?? [];
  const currentQuestion =
    game?.currentQuestion ?? questions[game?.currentQuestionIndex ?? 0] ?? null;
  const leaderboard = leaderboardQuery.data ?? [];

  const actionPending =
    startGame.isPending ||
    revealAnswer.isPending ||
    nextQuestion.isPending ||
    endGame.isPending ||
    restartGame.isPending ||
    updateQuestion.isPending ||
    updateSettings.isPending ||
    deleteGameQuestion.isPending ||
    restoreGameQuestion.isPending;
  const actionError =
    createGame.error ??
    addQuestion.error ??
    deleteGameQuestion.error ??
    restoreGameQuestion.error ??
    startGame.error ??
    revealAnswer.error ??
    nextQuestion.error ??
    endGame.error ??
    restartGame.error ??
    updateQuestion.error ??
    updateSettings.error;

  const cleanOptions = options.map((option) => option.trim());
  const parsedTimeLimit = Number.parseInt(timeLimit, 10);
  const timeLimitValid =
    Number.isInteger(parsedTimeLimit) && parsedTimeLimit >= 5 && parsedTimeLimit <= 600;
  const canSubmit =
    content.trim().length > 0 &&
    cleanOptions.length >= MIN_OPTIONS &&
    cleanOptions.every((option) => option.length > 0) &&
    correctIndex < cleanOptions.length &&
    timeLimitValid;

  function resetForm() {
    setContent('');
    setOptions(['', '']);
    setCorrectIndex(0);
    setTimeLimit('30');
    setEditingId(null);
  }

  function closeForm() {
    resetForm();
    setFormOpen(false);
  }

  function updateOption(index: number, value: string) {
    setOptions((current) => current.map((option, i) => (i === index ? value : option)));
  }

  function removeOption(index: number) {
    if (options.length <= MIN_OPTIONS) return;
    setOptions(options.filter((_, i) => i !== index));
    setCorrectIndex((previous) =>
      previous === index ? 0 : previous > index ? previous - 1 : previous
    );
  }

  function startEdit(question: HostGameQuestion) {
    setEditingId(question.id);
    setContent(question.content);
    setOptions(question.options.length >= MIN_OPTIONS ? question.options : [...question.options, '']);
    setCorrectIndex(
      question.correctOption !== undefined && question.correctOption < question.options.length
        ? question.correctOption
        : 0
    );
    setTimeLimit(String(question.timeLimitSec ?? 30));
    setFormOpen(true);
  }

  function submitQuestion() {
    if (!game || !canSubmit || addQuestion.isPending || updateQuestion.isPending) return;
    const input = {
      content: content.trim(),
      options: cleanOptions,
      correctOption: correctIndex,
      timeLimitSec: parsedTimeLimit,
    };
    if (editingId) {
      updateQuestion.mutate(
        { gameId: game.id, questionId: editingId, ...input },
        { onSuccess: () => closeForm() }
      );
      return;
    }
    addQuestion.mutate(input, { onSuccess: () => closeForm() });
  }

  function confirmNext() {
    if (!game) return;
    Alert.alert(
      'Chuyển sang câu tiếp theo?',
      'Khán giả sẽ được chuyển ngay sang câu kế tiếp và không thể gửi đáp án cho câu hiện tại.',
      [
        { text: 'Huỷ', style: 'cancel' },
        { text: 'Câu tiếp theo', onPress: () => nextQuestion.mutate(game.id) },
      ]
    );
  }

  function confirmEnd() {
    if (!game) return;
    Alert.alert(
      'Kết thúc quiz?',
      'Game sẽ khép lại và bảng xếp hạng chung cuộc được hiển thị cho toàn bộ phiên.',
      [
        { text: 'Huỷ', style: 'cancel' },
        { text: 'Kết thúc', style: 'destructive', onPress: () => endGame.mutate(game.id) },
      ]
    );
  }

  function confirmRestart() {
    if (!game) return;
    Alert.alert(
      'Chơi lại quiz?',
      'Điểm và câu trả lời của lượt trước sẽ bị xoá; câu hỏi được giữ nguyên và game bắt đầu lại từ câu đầu.',
      [
        { text: 'Huỷ', style: 'cancel' },
        {
          text: 'Chơi lại',
          onPress: () =>
            restartGame.mutate(game.id, {
              onSuccess: () => startGame.mutate(game.id),
            }),
        },
      ]
    );
  }

  function confirmDelete(question: HostGameQuestion) {
    if (!game) return;
    Alert.alert(
      'Xoá câu hỏi quiz?',
      `“${question.content}” sẽ ẩn khỏi game. Có thể khôi phục khi game chưa bắt đầu.`,
      [
        { text: 'Huỷ', style: 'cancel' },
        {
          text: 'Xoá câu hỏi',
          style: 'destructive',
          onPress: () => deleteGameQuestion.mutate({ gameId: game.id, questionId: question.id }),
        },
      ]
    );
  }

  function openQuestionForm() {
    resetForm();
    setFormOpen(true);
  }

  return (
    <View className="gap-3">
      <PanelHeader
        icon={RadioIcon}
        title="Quiz trắc nghiệm"
        count={questions.length}
        onRefresh={() => void gameQuery.refetch()}
        refreshing={gameQuery.isFetching}
      />
      <Text className="text-label text-muted-foreground">
        Host điều khiển từng câu và công bố đáp án.
      </Text>

      {actionError ? (
        <ErrorState
          variant="inline"
          message={hostErrorText(actionError, 'Không thực hiện được thao tác.')}
        />
      ) : null}

      {gameQuery.isPending ? (
        <LoadingBlock rows={3} label="Đang tải quiz" />
      ) : gameQuery.isError ? (
        <ErrorState
          variant="inline"
          message={hostErrorText(gameQuery.error, 'Không tải được quiz. Thử lại sau ít phút.')}
          onRetry={() => void gameQuery.refetch()}
        />
      ) : !game ? (
        <EmptyState
          icon={RadioIcon}
          title="Chưa có quiz"
          description="Khởi tạo game trắc nghiệm tương tác để khán giả trả lời trong phiên này."
          action={
            <Button
              className="mt-2 min-h-11"
              disabled={createGame.isPending}
              onPress={() => createGame.mutate()}>
              <Icon as={RadioIcon} className="size-4" />
              <Text>{createGame.isPending ? 'Đang khởi tạo…' : 'Khởi tạo quiz'}</Text>
            </Button>
          }
        />
      ) : (
        <>
          <Card className="gap-3 py-4">
            <CardContent className="gap-3 px-4">
              <View className="flex-row items-start gap-2">
                <View className="flex-1 gap-1">
                  <Text className="text-section text-foreground">Trò chơi trắc nghiệm</Text>
                  <Text className="text-label text-muted-foreground">
                    Tổng {questions.length} câu · Câu hiện tại{' '}
                    {questions.length > 0 ? (game.currentQuestionIndex ?? 0) + 1 : 0}/
                    {questions.length}
                  </Text>
                </View>
                <StatusPill
                  label={GAME_STATUS[game.status]?.label ?? game.status}
                  tone={GAME_STATUS[game.status]?.tone ?? 'neutral'}
                />
              </View>

              <View className="gap-1">
                <Text className="text-label text-muted-foreground">Kiểu hiển thị trên màn hình</Text>
                <View className="flex-row gap-2">
                  <Button
                    variant={game.displayMode === 'LETTERS' ? 'default' : 'outline'}
                    className="min-h-11 flex-1"
                    accessibilityState={{ selected: game.displayMode === 'LETTERS' }}
                    disabled={updateSettings.isPending}
                    onPress={() =>
                      updateSettings.mutate({ gameId: game.id, displayMode: 'LETTERS' })
                    }>
                    <Text>Chỉ chữ cái</Text>
                  </Button>
                  <Button
                    variant={game.displayMode !== 'LETTERS' ? 'default' : 'outline'}
                    className="min-h-11 flex-1"
                    accessibilityState={{ selected: game.displayMode !== 'LETTERS' }}
                    disabled={updateSettings.isPending}
                    onPress={() =>
                      updateSettings.mutate({ gameId: game.id, displayMode: 'FULL' })
                    }>
                    <Text>Đầy đủ nội dung</Text>
                  </Button>
                </View>
              </View>

              <View className="flex-row flex-wrap gap-2">
                {game.status === 'WAITING' ? (
                  <Button
                    variant="outline"
                    className="min-h-11"
                    disabled={actionPending}
                    onPress={openQuestionForm}>
                    <Icon as={PlusIcon} className="size-4" />
                    <Text>Thêm câu hỏi</Text>
                  </Button>
                ) : null}

                {game.status === 'WAITING' ? (
                  <Button
                    className="min-h-11"
                    disabled={actionPending || questions.length === 0}
                    onPress={() => startGame.mutate(game.id)}>
                    <Icon as={PlayIcon} className="size-4" />
                    <Text>{startGame.isPending ? 'Đang bắt đầu…' : 'Bắt đầu quiz'}</Text>
                  </Button>
                ) : null}

                {game.status === 'QUESTION_ACTIVE' ? (
                  <Button
                    className="min-h-11"
                    disabled={actionPending}
                    onPress={() => revealAnswer.mutate(game.id)}>
                    <Icon as={EyeIcon} className="size-4" />
                    <Text>{revealAnswer.isPending ? 'Đang công bố…' : 'Công bố đáp án'}</Text>
                  </Button>
                ) : null}

                {game.status === 'ROUND_REVEALED' ? (
                  <>
                    <Button className="min-h-11" disabled={actionPending} onPress={confirmNext}>
                      <Icon as={ChevronRightIcon} className="size-4" />
                      <Text>Câu tiếp theo</Text>
                    </Button>
                    <Button
                      variant="outline"
                      className="min-h-11"
                      disabled={actionPending}
                      onPress={confirmEnd}>
                      <Icon as={SquareIcon} className="size-4" />
                      <Text>Kết thúc</Text>
                    </Button>
                  </>
                ) : null}

                {game.status === 'ROUND_REVEALED' || game.status === 'FINISHED' ? (
                  <Button
                    variant="outline"
                    className="min-h-11"
                    disabled={actionPending}
                    onPress={confirmRestart}>
                    <Icon as={RotateCcwIcon} className="size-4" />
                    <Text>Chơi lại</Text>
                  </Button>
                ) : null}
              </View>

              {game.status === 'WAITING' && questions.length === 0 ? (
                <Text className="text-label text-warning-foreground">
                  Thêm ít nhất một câu hỏi trước khi bắt đầu.
                </Text>
              ) : null}
            </CardContent>
          </Card>

          {game.status === 'WAITING' && formOpen ? (
            <Card className="gap-3 py-4">
              <CardContent className="gap-3 px-4">
                <Text className="text-section text-foreground">
                  {editingId ? 'Sửa câu hỏi quiz' : 'Thêm câu hỏi quiz'}
                </Text>

                <View className="gap-1">
                  <Text className="text-label text-muted-foreground">Nội dung câu hỏi</Text>
                  <Input
                    value={content}
                    onChangeText={setContent}
                    placeholder="Ví dụ: Công nghệ nào xử lý phân tán trong microservices?"
                    accessibilityLabel="Nội dung câu hỏi quiz"
                    maxLength={300}
                  />
                </View>

                <View className="gap-2">
                  <Text className="text-label text-muted-foreground">
                    Các lựa chọn ({MIN_OPTIONS}–{MAX_OPTIONS}) — chọn nút chữ cái làm đáp án đúng
                  </Text>
                  {options.map((option, index) => (
                    <View key={`quiz-option-${index}`} className="gap-1">
                      <View className="flex-row items-center gap-2">
                        <Button
                          variant={correctIndex === index ? 'default' : 'outline'}
                          size="icon"
                          className="size-11"
                          accessibilityLabel={`Chọn ${optionLetter(index)} là đáp án đúng`}
                          accessibilityState={{ selected: correctIndex === index }}
                          onPress={() => setCorrectIndex(index)}>
                          <Text>{optionLetter(index)}</Text>
                        </Button>
                        <Input
                          className="flex-1"
                          value={option}
                          onChangeText={(value) => updateOption(index, value)}
                          placeholder={`Lựa chọn ${optionLetter(index)}`}
                          accessibilityLabel={`Lựa chọn ${optionLetter(index)}`}
                          maxLength={120}
                        />
                        {options.length > MIN_OPTIONS ? (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-11"
                            accessibilityLabel={`Xoá lựa chọn ${optionLetter(index)}`}
                            onPress={() => removeOption(index)}>
                            <Icon as={Trash2Icon} className="size-5 text-destructive-strong" />
                          </Button>
                        ) : null}
                      </View>
                      {correctIndex === index ? (
                        <Text className="ml-14 text-label text-success">Đáp án đúng</Text>
                      ) : null}
                    </View>
                  ))}
                  {options.length < MAX_OPTIONS ? (
                    <Button
                      variant="outline"
                      className="min-h-11 self-start"
                      accessibilityLabel="Thêm lựa chọn quiz"
                      onPress={() => setOptions((current) => [...current, ''])}>
                      <Icon as={PlusIcon} className="size-4" />
                      <Text>Thêm lựa chọn</Text>
                    </Button>
                  ) : null}
                </View>

                <View className="gap-1">
                  <Text className="text-label text-muted-foreground">
                    Thời gian trả lời (giây, 5–600)
                  </Text>
                  <Input
                    value={timeLimit}
                    onChangeText={setTimeLimit}
                    keyboardType="number-pad"
                    maxLength={3}
                    accessibilityLabel="Thời gian trả lời mỗi câu, tính bằng giây"
                  />
                  {!timeLimitValid ? (
                    <Text className="text-label text-destructive-strong">
                      Thời gian phải từ 5 đến 600 giây.
                    </Text>
                  ) : null}
                </View>

                <View className="flex-row gap-2">
                  <Button
                    variant="ghost"
                    className="min-h-11 flex-1"
                    disabled={addQuestion.isPending}
                    onPress={closeForm}>
                    <Text>Huỷ</Text>
                  </Button>
                  <Button
                    className="min-h-11 flex-1"
                    disabled={!canSubmit || addQuestion.isPending}
                    onPress={submitQuestion}>
                    <Text>
                      {updateQuestion.isPending
                        ? 'Đang lưu…'
                        : addQuestion.isPending
                          ? 'Đang lưu…'
                          : editingId
                            ? 'Lưu thay đổi'
                            : 'Lưu câu hỏi'}
                    </Text>
                  </Button>
                </View>
              </CardContent>
            </Card>
          ) : null}

          {currentQuestion && game.status !== 'WAITING' ? (
            <Card className="gap-3 py-4">
              <CardContent className="gap-3 px-4">
                <View className="flex-row items-center justify-between gap-2">
                  <Text className="text-label text-muted-foreground">
                    Câu {(game.currentQuestionIndex ?? 0) + 1}/{questions.length || '—'}
                  </Text>
                  <Text className="text-label text-muted-foreground">
                    Thời gian: {currentQuestion.timeLimitSec ?? 30}s
                  </Text>
                </View>
                <Text className="text-section text-foreground">{currentQuestion.content}</Text>

                <View className="gap-2">
                  {currentQuestion.options.map((option, index) => {
                    const revealed = game.status === 'ROUND_REVEALED' || game.status === 'FINISHED';
                    const isCorrect =
                      currentQuestion.correctOption !== undefined &&
                      currentQuestion.correctOption === index;
                    return (
                      <View
                        key={`current-${currentQuestion.id}-${index}`}
                        className={cn(
                          'min-h-11 flex-row items-center gap-2 rounded-control bg-secondary px-3 py-2',
                          revealed && isCorrect && 'bg-success/10'
                        )}>
                        <View className="size-7 items-center justify-center rounded-badge bg-card">
                          <Text className="text-label text-muted-foreground">
                            {optionLetter(index)}
                          </Text>
                        </View>
                        <Text className="flex-1 text-body text-foreground">{option}</Text>
                        {revealed && isCorrect ? (
                          <Icon as={CheckIcon} className="size-5 text-success" />
                        ) : null}
                      </View>
                    );
                  })}
                </View>
              </CardContent>
            </Card>
          ) : null}

          {game.status === 'WAITING' ? (
            <Card className="gap-3 py-4">
              <CardContent className="gap-2 px-4">
                <Text className="text-section text-foreground">
                  Danh sách câu hỏi ({questions.length})
                </Text>

                {questions.length === 0 ? (
                  <Text className="text-body text-muted-foreground">
                    Chưa có câu hỏi nào. Thêm câu hỏi để bắt đầu game.
                  </Text>
                ) : (
                  questions.map((question, index) => (
                    <View
                      key={question.id}
                      className="flex-row items-center gap-2 rounded-control bg-secondary p-3">
                      <View className="size-8 items-center justify-center rounded-badge bg-card">
                        <Text className="text-label text-muted-foreground">{index + 1}</Text>
                      </View>
                      <View className="flex-1 gap-0.5">
                        <Text className="text-body text-foreground" numberOfLines={2}>
                          {question.content}
                        </Text>
                        <Text className="text-label text-muted-foreground">
                          {question.options.length} lựa chọn · đáp án{' '}
                          {optionLetter(question.correctOption ?? 0)}
                        </Text>
                      </View>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-11"
                        accessibilityLabel={`Sửa câu hỏi quiz: ${question.content}`}
                        disabled={actionPending}
                        onPress={() => startEdit(question)}>
                        <Icon as={PencilIcon} className="size-5 text-primary" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-11"
                        accessibilityLabel={`Xoá câu hỏi quiz: ${question.content}`}
                        disabled={actionPending}
                        onPress={() => confirmDelete(question)}>
                        <Icon as={Trash2Icon} className="size-5 text-destructive-strong" />
                      </Button>
                    </View>
                  ))
                )}

                {deletedQuestions.length > 0 ? (
                  <View className="gap-2 pt-1">
                    <Text className="text-label font-semibold text-foreground">
                      Câu hỏi đã xoá ({deletedQuestions.length})
                    </Text>
                    {deletedQuestions.map((question) => (
                      <View
                        key={question.id}
                        className="flex-row items-center gap-2 rounded-control bg-secondary p-3">
                        <Text className="flex-1 text-body text-muted-foreground line-through">
                          {question.content}
                        </Text>
                        <Button
                          variant="ghost"
                          className="min-h-11"
                          accessibilityLabel={`Khôi phục câu hỏi quiz: ${question.content}`}
                          disabled={actionPending}
                          onPress={() =>
                            restoreGameQuestion.mutate({
                              gameId: game.id,
                              questionId: question.id,
                            })
                          }>
                          <Icon as={RotateCcwIcon} className="size-4" />
                          <Text>Khôi phục</Text>
                        </Button>
                      </View>
                    ))}
                  </View>
                ) : null}
              </CardContent>
            </Card>
          ) : null}

          <Card className="gap-3 py-4">
            <CardContent className="gap-2 px-4">
              <View className="flex-row items-center gap-2">
                <Icon as={TrophyIcon} className="size-5 text-warning-foreground" />
                <Text className="flex-1 text-section text-foreground">Bảng xếp hạng</Text>
              </View>

              {leaderboardQuery.isPending ? (
                <LoadingBlock rows={2} label="Đang tải bảng xếp hạng" />
              ) : leaderboardQuery.isError ? (
                <ErrorState
                  variant="inline"
                  message={hostErrorText(leaderboardQuery.error, 'Không tải được bảng xếp hạng.')}
                  onRetry={() => void leaderboardQuery.refetch()}
                />
              ) : leaderboard.length === 0 ? (
                <Text className="text-body text-muted-foreground">
                  Chưa có dữ liệu xếp hạng. Người trả lời đúng sẽ xuất hiện tại đây.
                </Text>
              ) : (
                leaderboard.map((entry) => (
                  <View
                    key={entry.userId}
                    className="min-h-11 flex-row items-center gap-2 rounded-control bg-secondary px-3 py-2">
                    <View className="size-8 items-center justify-center rounded-badge bg-card">
                      <Text className="text-label font-semibold text-foreground">{entry.rank}</Text>
                    </View>
                    <Text className="flex-1 text-body text-foreground">
                      Người chơi ({entry.userId.slice(-6)})
                    </Text>
                    <View className="items-end">
                      <Text className="text-body text-foreground">{entry.totalScore} điểm</Text>
                      <Text className="text-label text-muted-foreground">
                        {entry.correctCount} câu đúng
                      </Text>
                    </View>
                  </View>
                ))
              )}
            </CardContent>
          </Card>
        </>
      )}
    </View>
  );
}
