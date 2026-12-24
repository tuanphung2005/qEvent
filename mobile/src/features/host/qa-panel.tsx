import { MessageSquareIcon, PencilIcon, RotateCcwIcon, Trash2Icon } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, View } from 'react-native';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { LoadingBlock } from '@/components/loading-state';
import { PanelHeader } from '@/components/panel-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { formatDateTime } from '@/lib/format';
import {
  useDeleteHostQuestion,
  useHostQuestions,
  useRestoreHostQuestion,
  useUpdateHostQuestion,
  type HostQuestion,
} from './api';
import { hostErrorText } from './lib';

export function QaPanel({ sessionId }: { sessionId: string }) {
  const questionsQuery = useHostQuestions(sessionId, 5_000);
  const updateQuestion = useUpdateHostQuestion(sessionId);
  const deleteQuestion = useDeleteHostQuestion(sessionId);
  const restoreQuestion = useRestoreHostQuestion(sessionId);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');

  const questions = [...(questionsQuery.data?.questions ?? [])].sort((a, b) => {
    if (b.upvotes !== a.upvotes) return b.upvotes - a.upvotes;
    return Date.parse(b.createdAt) - Date.parse(a.createdAt);
  });
  const deletedQuestions = questionsQuery.data?.deletedQuestions ?? [];
  const pending = updateQuestion.isPending || deleteQuestion.isPending || restoreQuestion.isPending;
  const actionError = updateQuestion.error ?? deleteQuestion.error ?? restoreQuestion.error;

  function startEditing(question: HostQuestion) {
    setEditingId(question.id);
    setEditContent(question.content);
  }

  function cancelEditing() {
    setEditingId(null);
    setEditContent('');
  }

  function saveEditing() {
    if (!editingId || !editContent.trim() || updateQuestion.isPending) return;
    updateQuestion.mutate(
      { questionId: editingId, content: editContent.trim() },
      { onSuccess: cancelEditing }
    );
  }

  function confirmDelete(question: HostQuestion) {
    Alert.alert(
      'Xoá câu hỏi?',
      'Câu hỏi sẽ ẩn khỏi bảng tương tác của phiên. Có thể khôi phục ở mục “Câu hỏi đã xoá”.',
      [
        { text: 'Huỷ', style: 'cancel' },
        {
          text: 'Xoá câu hỏi',
          style: 'destructive',
          onPress: () => deleteQuestion.mutate(question.id),
        },
      ]
    );
  }

  return (
    <View className="gap-3">
      <PanelHeader
        icon={MessageSquareIcon}
        title="Hỏi & Đáp"
        count={questions.length}
        onRefresh={() => void questionsQuery.refetch()}
        refreshing={questionsQuery.isFetching}
      />
      <Text className="text-label text-muted-foreground">
        Câu hỏi nhiều bình chọn hiển thị đầu tiên.
      </Text>

      {actionError ? (
        <ErrorState
          variant="inline"
          message={hostErrorText(actionError, 'Không thực hiện được thao tác.')}
        />
      ) : null}

      {questionsQuery.isPending ? (
        <LoadingBlock rows={3} label="Đang tải câu hỏi" />
      ) : questionsQuery.isError ? (
        <ErrorState
          variant="inline"
          message={hostErrorText(
            questionsQuery.error,
            'Không tải được danh sách câu hỏi. Thử lại sau ít phút.'
          )}
          onRetry={() => void questionsQuery.refetch()}
        />
      ) : questions.length === 0 ? (
        <EmptyState
          icon={MessageSquareIcon}
          title="Chưa có câu hỏi"
          description="Khán giả sẽ gửi câu hỏi tại đây khi phiên bắt đầu."
        />
      ) : (
        <Card className="gap-0 py-0">
          <CardContent className="gap-2 p-3">
            {questions.map((question) => (
              <View
                key={question.id}
                className="flex-row items-start gap-3 rounded-control bg-secondary p-3">
                <View className="w-12 items-center justify-center rounded-control bg-card py-1">
                  <Text className="text-section font-bold text-primary">{question.upvotes}</Text>
                  <Text className="text-label text-muted-foreground">phiếu</Text>
                </View>
                <View className="flex-1 gap-1">
                  {editingId === question.id ? (
                    <View className="gap-2">
                      <Input
                        value={editContent}
                        onChangeText={setEditContent}
                        multiline
                        maxLength={500}
                        accessibilityLabel="Nội dung câu hỏi sau khi sửa"
                      />
                      <View className="flex-row gap-2">
                        <Button
                          variant="ghost"
                          className="min-h-11 flex-1"
                          disabled={updateQuestion.isPending}
                          onPress={cancelEditing}>
                          <Text>Huỷ</Text>
                        </Button>
                        <Button
                          className="min-h-11 flex-1"
                          disabled={!editContent.trim() || updateQuestion.isPending}
                          onPress={saveEditing}>
                          <Text>{updateQuestion.isPending ? 'Đang lưu…' : 'Lưu'}</Text>
                        </Button>
                      </View>
                    </View>
                  ) : (
                    <>
                      <Text className="text-body text-foreground">{question.content}</Text>
                      <Text className="text-label text-muted-foreground">
                        {formatDateTime(question.createdAt)}
                      </Text>
                    </>
                  )}
                </View>
                {editingId === question.id ? null : (
                  <View className="flex-row items-center">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-11"
                      accessibilityLabel={`Sửa câu hỏi: ${question.content}`}
                      disabled={pending}
                      onPress={() => startEditing(question)}>
                      <Icon as={PencilIcon} className="size-5 text-muted-foreground" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-11"
                      accessibilityLabel={`Xoá câu hỏi: ${question.content}`}
                      disabled={pending}
                      onPress={() => confirmDelete(question)}>
                      <Icon as={Trash2Icon} className="size-5 text-destructive-strong" />
                    </Button>
                  </View>
                )}
              </View>
            ))}
          </CardContent>
        </Card>
      )}

      {deletedQuestions.length > 0 ? (
        <Card className="gap-0 py-0">
          <CardContent className="gap-2 p-3">
            <Text className="text-section text-foreground">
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
                  accessibilityLabel={`Khôi phục câu hỏi: ${question.content}`}
                  disabled={pending}
                  onPress={() => restoreQuestion.mutate(question.id)}>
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
