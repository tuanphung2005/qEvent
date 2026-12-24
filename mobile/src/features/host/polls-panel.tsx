import {
  BarChart3Icon,
  PencilIcon,
  PlusIcon,
  PowerIcon,
  RotateCcwIcon,
  Trash2Icon,
} from 'lucide-react-native';
import { useState } from 'react';
import { Alert, View } from 'react-native';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { LoadingBlock } from '@/components/loading-state';
import { PanelHeader } from '@/components/panel-header';
import { StatusPill } from '@/components/status-pill';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';
import { pollPercent, pollTotal } from '@/features/engagement/lib';
import {
  useCreateHostPoll,
  useDeleteHostPoll,
  useHostPolls,
  useRestoreHostPoll,
  useUpdateHostPoll,
  type HostPoll,
} from './api';
import { hostErrorText } from './lib';

const MAX_OPTIONS = 6;
const MIN_OPTIONS = 2;

export function PollsPanel({ sessionId }: { sessionId: string }) {
  const pollsQuery = useHostPolls(sessionId, 5_000);
  const createPoll = useCreateHostPoll(sessionId);
  const updatePoll = useUpdateHostPoll(sessionId);
  const deletePoll = useDeleteHostPoll(sessionId);
  const restorePoll = useRestoreHostPoll(sessionId);

  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [options, setOptions] = useState<string[]>(['', '']);
  const [editingId, setEditingId] = useState<string | null>(null);

  const polls = pollsQuery.data?.polls ?? [];
  const deletedPolls = pollsQuery.data?.deletedPolls ?? [];
  const pending =
    createPoll.isPending || updatePoll.isPending || deletePoll.isPending || restorePoll.isPending;
  const actionError = createPoll.error ?? updatePoll.error ?? deletePoll.error ?? restorePoll.error;

  const cleanOptions = options.map((option) => option.trim());
  const canSubmit =
    title.trim().length > 0 &&
    cleanOptions.length >= MIN_OPTIONS &&
    cleanOptions.every((option) => option.length > 0);

  function resetForm() {
    setTitle('');
    setOptions(['', '']);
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
    setOptions((current) =>
      current.length <= MIN_OPTIONS ? current : current.filter((_, i) => i !== index)
    );
  }

  function startEdit(poll: HostPoll) {
    setEditingId(poll.id);
    setTitle(poll.title);
    setOptions(poll.options.map((option) => option.content));
    setFormOpen(true);
  }

  function submit() {
    if (!canSubmit || createPoll.isPending || updatePoll.isPending) return;
    if (editingId) {
      updatePoll.mutate(
        { pollId: editingId, title: title.trim(), options: cleanOptions },
        { onSuccess: () => closeForm() }
      );
      return;
    }
    createPoll.mutate(
      { title: title.trim(), options: cleanOptions },
      { onSuccess: () => closeForm() }
    );
  }

  function confirmDelete(poll: HostPoll) {
    Alert.alert(
      'Xoá bình chọn?',
      `“${poll.title}” sẽ ẩn khỏi phiên. Phiếu bình chọn được giữ nguyên và có thể khôi phục.`,
      [
        { text: 'Huỷ', style: 'cancel' },
        {
          text: 'Xoá bình chọn',
          style: 'destructive',
          onPress: () => deletePoll.mutate(poll.id),
        },
      ]
    );
  }

  return (
    <View className="gap-3">
      <PanelHeader
        icon={BarChart3Icon}
        title="Bình chọn"
        count={polls.length}
        onRefresh={() => void pollsQuery.refetch()}
        refreshing={pollsQuery.isFetching}
      />
      {actionError ? (
        <ErrorState
          variant="inline"
          message={hostErrorText(actionError, 'Không thực hiện được thao tác.')}
        />
      ) : null}

      {!formOpen ? (
        <Button
          variant="outline"
          className="min-h-11 self-start"
          accessibilityLabel="Tạo bình chọn mới"
          onPress={() => setFormOpen(true)}>
          <Icon as={PlusIcon} className="size-4" />
          <Text>Tạo bình chọn</Text>
        </Button>
      ) : (
        <Card className="gap-3 py-4">
          <CardContent className="gap-3 px-4">
            <Text className="text-section text-foreground">
              {editingId ? 'Sửa bình chọn' : 'Tạo bình chọn mới'}
            </Text>
            <View className="gap-1">
              <Text className="text-label text-muted-foreground">Nội dung bình chọn</Text>
              <Input
                value={title}
                onChangeText={setTitle}
                placeholder="Ví dụ: Bạn thấy phiên hôm nay thế nào?"
                accessibilityLabel="Nội dung bình chọn"
                maxLength={200}
              />
            </View>

            <View className="gap-2">
              <Text className="text-label text-muted-foreground">
                Các lựa chọn ({MIN_OPTIONS}–{MAX_OPTIONS})
              </Text>
              {options.map((option, index) => (
                <View key={`poll-option-${index}`} className="flex-row items-center gap-2">
                  <Input
                    className="flex-1"
                    value={option}
                    onChangeText={(value) => updateOption(index, value)}
                    placeholder={`Lựa chọn ${index + 1}`}
                    accessibilityLabel={`Lựa chọn ${index + 1}`}
                    maxLength={100}
                  />
                  {options.length > MIN_OPTIONS ? (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-11"
                      accessibilityLabel={`Xoá lựa chọn ${index + 1}`}
                      onPress={() => removeOption(index)}>
                      <Icon as={Trash2Icon} className="size-5 text-destructive-strong" />
                    </Button>
                  ) : null}
                </View>
              ))}
              {options.length < MAX_OPTIONS ? (
                <Button
                  variant="outline"
                  className="min-h-11 self-start"
                  accessibilityLabel="Thêm lựa chọn"
                  onPress={() => setOptions((current) => [...current, ''])}>
                  <Icon as={PlusIcon} className="size-4" />
                  <Text>Thêm lựa chọn</Text>
                </Button>
              ) : null}
            </View>

            <View className="flex-row gap-2">
              <Button
                variant="ghost"
                className="min-h-11 flex-1"
                disabled={createPoll.isPending}
                onPress={closeForm}>
                <Text>Huỷ</Text>
              </Button>
              <Button
                className="min-h-11 flex-1"
                disabled={!canSubmit || createPoll.isPending}
                onPress={submit}>
                <Text>
                  {createPoll.isPending || updatePoll.isPending
                    ? 'Đang lưu…'
                    : editingId
                      ? 'Lưu thay đổi'
                      : 'Tạo bình chọn'}
                </Text>
              </Button>
            </View>
          </CardContent>
        </Card>
      )}

      {pollsQuery.isPending ? (
        <LoadingBlock rows={2} label="Đang tải bình chọn" />
      ) : pollsQuery.isError ? (
        <ErrorState
          variant="inline"
          message={hostErrorText(
            pollsQuery.error,
            'Không tải được danh sách bình chọn. Thử lại sau ít phút.'
          )}
          onRetry={() => void pollsQuery.refetch()}
        />
      ) : polls.length === 0 ? (
        <EmptyState
          icon={BarChart3Icon}
          title="Chưa có bình chọn"
          description="Tạo bình chọn đầu tiên để thu thập ý kiến khán giả trong phiên."
        />
      ) : (
        polls.map((poll) => {
          const total = pollTotal(poll);
          return (
            <Card key={poll.id} className="gap-3 py-4">
              <CardContent className="gap-3 px-4">
                <View className="flex-row items-start gap-2">
                  <View className="flex-1 gap-1">
                    <Text className="text-section text-foreground">{poll.title}</Text>
                    <Text className="text-label text-muted-foreground">
                      Tổng số: {total} lượt bình chọn
                    </Text>
                  </View>
                  <StatusPill
                    label={poll.isActive ? 'Đang mở' : 'Đã đóng'}
                    tone={poll.isActive ? 'success' : 'neutral'}
                  />
                </View>

                <View className="gap-2">
                  {poll.options.map((option) => {
                    const percent = pollPercent(option.voteCount, total);
                    return (
                      <View key={option.id} className="gap-1">
                        <View className="flex-row items-center justify-between gap-2">
                          <Text className="flex-1 text-body text-foreground">{option.content}</Text>
                          <Text className="text-label text-muted-foreground">
                            {option.voteCount} phiếu · {percent}%
                          </Text>
                        </View>
                        <Progress
                          value={percent}
                          className="h-2"
                          accessibilityLabel={`${option.content}: ${percent}%`}
                        />
                      </View>
                    );
                  })}
                </View>

                <View className="flex-row gap-2">
                  <Button
                    variant="outline"
                    className="min-h-11 flex-1"
                    disabled={pending}
                    accessibilityLabel={
                      poll.isActive
                        ? `Đóng bình chọn ${poll.title}`
                        : `Mở lại bình chọn ${poll.title}`
                    }
                    onPress={() =>
                      updatePoll.mutate({ pollId: poll.id, isActive: !poll.isActive })
                    }>
                    <Icon as={PowerIcon} className="size-4" />
                    <Text>{poll.isActive ? 'Đóng bình chọn' : 'Mở lại'}</Text>
                  </Button>
                  <Button
                    variant="ghost"
                    className="min-h-11"
                    disabled={pending}
                    accessibilityLabel={`Sửa bình chọn ${poll.title}`}
                    onPress={() => startEdit(poll)}>
                    <Icon as={PencilIcon} className="size-4 text-primary" />
                    <Text>Sửa</Text>
                  </Button>
                  <Button
                    variant="ghost"
                    className="min-h-11"
                    disabled={pending}
                    accessibilityLabel={`Xoá bình chọn ${poll.title}`}
                    onPress={() => confirmDelete(poll)}>
                    <Icon as={Trash2Icon} className="size-5 text-destructive-strong" />
                    <Text className="text-destructive-strong">Xoá</Text>
                  </Button>
                </View>
              </CardContent>
            </Card>
          );
        })
      )}

      {deletedPolls.length > 0 ? (
        <Card className="gap-0 py-0">
          <CardContent className="gap-2 p-3">
            <Text className="text-section text-foreground">
              Bình chọn đã xoá ({deletedPolls.length})
            </Text>
            {deletedPolls.map((poll) => (
              <View
                key={poll.id}
                className="flex-row items-center gap-2 rounded-control bg-secondary p-3">
                <Text className="flex-1 text-body text-muted-foreground line-through">
                  {poll.title}
                </Text>
                <Button
                  variant="ghost"
                  className="min-h-11"
                  accessibilityLabel={`Khôi phục bình chọn: ${poll.title}`}
                  disabled={pending}
                  onPress={() => restorePoll.mutate(poll.id)}>
                  <Icon as={RotateCcwIcon} className="size-4" />
                  <Text>Khôi phục</Text>
                </Button>
              </View>
            ))}
          </CardContent>
        </Card>
      ) : null}
    </View>
  );
}
