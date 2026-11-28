import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { ScreenHeader } from '../components/ScreenHeader';
import { useAuth } from '../context/AuthContext';
import { hubService } from '../services/hubService';
import { Colors, Radius, Spacing } from '../theme/tokens';
import {
  BookItem,
  BookRecommendation,
  BookReview,
  Genre,
  ReadingListEntry,
  ReadingShelf,
  ReviewerProfile,
  ShortVideoReel,
} from '../types';

const GENRES: Genre[] = ['Security & Tech', 'Sci-Fi', 'Engineering', 'Mystery', 'Productivity'];

const ReelPlayerCard: React.FC<{
  reel: ShortVideoReel;
  userId: string;
  isFollowing: boolean;
  onLike: () => void;
  onFollow: () => void;
  onOpenComments: () => void;
  onBookmark: () => void;
}> = ({ reel, userId, isFollowing, onLike, onFollow, onOpenComments, onBookmark }) => {
  const [playing, setPlaying] = useState(true);
  const [sec, setSec] = useState(3);

  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => setSec((p) => (p + 1 > reel.durationSec ? 0 : p + 1)), 1000);
    return () => clearInterval(t);
  }, [playing, reel.durationSec]);

  const liked = reel.likedByIds.includes(userId);
  const pct = Math.min(100, Math.round((sec / reel.durationSec) * 100));

  return (
    <View style={[styles.reelCard, { backgroundColor: reel.backdropColor }]}>
      <TouchableOpacity activeOpacity={0.9} onPress={() => setPlaying((p) => !p)}>
        <View style={styles.reelTop}>
          <Text style={styles.reelBook}>{reel.bookTitle}</Text>
          <Text style={styles.reelTimer}>
            {playing ? 'Playing' : 'Paused'} • {sec}s/{reel.durationSec}s
          </Text>
        </View>
        <Text style={styles.reelHook}>{reel.hookTitle}</Text>
        <Text style={styles.reelCaption}>{reel.caption}</Text>
        <View style={styles.reelTrack}>
          <View style={[styles.reelFill, { width: `${pct}%` }]} />
        </View>
      </TouchableOpacity>

      <View style={styles.reelFooter}>
        <Text style={styles.reelCreator}>
          {reel.creatorName} ({reel.creatorHandle})
        </Text>
        <TouchableOpacity style={styles.followPill} onPress={onFollow}>
          <Text style={styles.followPillText}>{isFollowing ? 'Following' : 'Follow'}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.reelActions}>
        <TouchableOpacity style={styles.reelActBtn} onPress={onLike}>
          <Ionicons name={liked ? 'heart' : 'heart-outline'} size={19} color={liked ? '#F472B6' : '#fff'} />
          <Text style={styles.reelActTxt}>{reel.likesCount}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.reelActBtn} onPress={onOpenComments}>
          <Ionicons name="chatbubble-outline" size={18} color="#fff" />
          <Text style={styles.reelActTxt}>{reel.comments.length}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.reelActBtn} onPress={onBookmark}>
          <Ionicons name="bookmark-outline" size={18} color="#fff" />
          <Text style={styles.reelActTxt}>Save</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export const BookHubScreen: React.FC = () => {
  const { user } = useAuth();
  const [tab, setTab] = useState<'REELS' | 'DISCOVER' | 'LIST' | 'SOCIAL'>('REELS');
  const [books, setBooks] = useState<BookItem[]>([]);
  const [reviews, setReviews] = useState<BookReview[]>([]);
  const [reels, setReels] = useState<ShortVideoReel[]>([]);
  const [reviewers, setReviewers] = useState<ReviewerProfile[]>([]);
  const [readingList, setReadingList] = useState<ReadingListEntry[]>([]);
  const [followingIds, setFollowingIds] = useState<string[]>([]);
  const [preferredGenres, setPreferredGenres] = useState<Genre[]>([]);
  const [recommendations, setRecommendations] = useState<BookRecommendation[]>([]);

  const [query, setQuery] = useState('');
  const [selectedBook, setSelectedBook] = useState<BookItem | null>(null);
  const [editingReviewId, setEditingReviewId] = useState<string | undefined>(undefined);
  const [rating, setRating] = useState(5);
  const [commentText, setCommentText] = useState('');
  const [commentReelId, setCommentReelId] = useState<string | null>(null);
  const [reelCommentInput, setReelCommentInput] = useState('');

  const loadData = useCallback(async () => {
    if (!user) return;
    const data = await hubService.getBookHubData(user);
    setBooks(data.books);
    setReviews(data.reviews);
    setReels(data.reels);
    setReviewers(data.reviewers);
    setReadingList(data.readingList);
    setFollowingIds(data.followingIds);
    setPreferredGenres(data.preferredGenres);
    setRecommendations(data.recommendations);
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      void loadData();
    }, [loadData])
  );

  if (!user) return null;

  const activeReel = reels.find((r) => r.id === commentReelId) ?? null;
  const filteredBooks = books.filter((b) => {
    const q = query.trim().toLowerCase();
    return !q || `${b.title} ${b.author} ${b.genre}`.toLowerCase().includes(q);
  });

  const handleSaveReview = async () => {
    if (!selectedBook) return;
    try {
      await hubService.saveBookReview(user, {
        reviewId: editingReviewId,
        bookId: selectedBook.id,
        rating,
        comment: commentText,
      });
      setEditingReviewId(undefined);
      setCommentText('');
      setRating(5);
      await loadData();
      Alert.alert('Saved', editingReviewId ? 'Review updated.' : 'Review published.');
    } catch (err) {
      Alert.alert('Error', (err as Error).message);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title="Book Reviews & Social" subtitle="Reviews, Short Videos, Reading Lists & Recs" />

      <View style={styles.tabBar}>
        {(['REELS', 'DISCOVER', 'LIST', 'SOCIAL'] as const).map((t) => (
          <TouchableOpacity
            key={t}
            style={[styles.tabBtn, tab === t && styles.tabActive]}
            onPress={() => setTab(t)}
          >
            <Text style={[styles.tabTxt, tab === t && styles.tabTxtActive]}>
              {t === 'LIST' ? 'Reading' : t}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {tab === 'REELS' ? (
          reels.map((r) => (
            <ReelPlayerCard
              key={r.id}
              reel={r}
              userId={user.id}
              isFollowing={followingIds.includes(r.creatorId)}
              onLike={() => void hubService.toggleReelLike(user, r.id).then(loadData)}
              onFollow={() => void hubService.toggleFollowReviewer(user, r.creatorId).then(loadData)}
              onOpenComments={() => setCommentReelId(r.id)}
              onBookmark={() => {
                void hubService.updateReadingProgress(user, r.bookId, { shelf: 'WANT_TO_READ' }).then(loadData);
                Alert.alert('Saved', `"${r.bookTitle}" added to Want to Read.`);
              }}
            />
          ))
        ) : tab === 'DISCOVER' ? (
          <>
            <TextInput
              style={styles.searchInput}
              value={query}
              onChangeText={setQuery}
              placeholder="Search books, authors, or genres..."
            />

            <Text style={styles.secTitle}>Personalized Recommendations</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: Spacing.md }}>
              {recommendations.map((rec) => (
                <TouchableOpacity
                  key={rec.book.id}
                  style={styles.recCard}
                  onPress={() => setSelectedBook(rec.book)}
                >
                  <View style={[styles.recCover, { backgroundColor: rec.book.coverColor }]}>
                    <Text style={styles.recGenre}>{rec.book.genre}</Text>
                    <Text style={styles.recTitle} numberOfLines={2}>{rec.book.title}</Text>
                  </View>
                  <Text style={styles.recReason} numberOfLines={2}>{rec.reason}</Text>
                  <Text style={styles.recRate}>★ {rec.avgRating} ({rec.reviewCount})</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.secTitle}>Browse Books & Ratings</Text>
            {filteredBooks.map((book) => {
              const bookRevs = reviews.filter((r) => r.bookId === book.id);
              const avg =
                bookRevs.length > 0
                  ? (bookRevs.reduce((s, r) => s + r.rating, 0) / bookRevs.length).toFixed(1)
                  : '4.5';
              return (
                <TouchableOpacity key={book.id} style={styles.card} onPress={() => setSelectedBook(book)}>
                  <Text style={styles.bookTitle}>{book.title}</Text>
                  <Text style={styles.meta}>
                    {book.author} • {book.genre} • ★ {avg} ({bookRevs.length} reviews)
                  </Text>
                </TouchableOpacity>
              );
            })}
          </>
        ) : tab === 'LIST' ? (
          readingList.length === 0 ? (
            <Text style={styles.meta}>No books on your reading list yet. Add one from Discover!</Text>
          ) : (
            readingList.map((entry) => {
              const book = books.find((b) => b.id === entry.bookId);
              if (!book) return null;
              const pct = Math.min(100, Math.round((entry.pagesRead / book.totalPages) * 100));
              return (
                <View key={entry.bookId} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.bookTitle}>{book.title}</Text>
                    <Text style={styles.pct}>{pct}%</Text>
                  </View>
                  <Text style={styles.meta}>
                    {entry.shelf.replace(/_/g, ' ')} • {entry.pagesRead}/{book.totalPages} pages
                  </Text>
                  <View style={styles.progTrack}>
                    <View style={[styles.progFill, { width: `${pct}%` }]} />
                  </View>
                  <View style={styles.progBtns}>
                    <TouchableOpacity
                      style={styles.smBtn}
                      onPress={() =>
                        void hubService.updateReadingProgress(user, book.id, { pagesRead: entry.pagesRead + 20 }).then(loadData)
                      }
                    >
                      <Text style={styles.smBtnTxt}>+20 pages</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.smBtn, { backgroundColor: Colors.successSoft }]}
                      onPress={() =>
                        void hubService.updateReadingProgress(user, book.id, { shelf: 'COMPLETED' }).then(loadData)
                      }
                    >
                      <Text style={[styles.smBtnTxt, { color: Colors.success }]}>Mark Completed</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })
          )
        ) : (
          <>
            <View style={styles.card}>
              <Text style={styles.secTitle}>Preferred Genres (Updates Recommendations)</Text>
              <View style={styles.chipWrap}>
                {GENRES.map((g) => {
                  const active = preferredGenres.includes(g);
                  return (
                    <TouchableOpacity
                      key={g}
                      style={[styles.chip, active && styles.chipActive]}
                      onPress={() => void hubService.togglePreferredGenre(user, g).then(loadData)}
                    >
                      <Text style={[styles.chipTxt, active && styles.chipTxtActive]}>{g}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <Text style={styles.secTitle}>Reviewers & Creators</Text>
            {reviewers.map((rev) => {
              const following = followingIds.includes(rev.id);
              return (
                <View key={rev.id} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.bookTitle}>{rev.name} ({rev.department})</Text>
                      <Text style={styles.meta}>{rev.handle} • {rev.followersCount} followers</Text>
                      <Text style={styles.meta}>{rev.bio}</Text>
                    </View>
                    <TouchableOpacity
                      style={[styles.followBtn, following && { backgroundColor: Colors.neutralSoft }]}
                      onPress={() => void hubService.toggleFollowReviewer(user, rev.id).then(loadData)}
                    >
                      <Text style={[styles.followTxt, following && { color: Colors.textPrimary }]}>
                        {following ? 'Following' : 'Follow'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </>
        )}
      </ScrollView>

      {/* Book Detail + Create/Edit Review Modal */}
      <Modal visible={Boolean(selectedBook)} transparent animationType="slide" onRequestClose={() => setSelectedBook(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            {selectedBook ? (
              <ScrollView>
                <View style={styles.rowBetween}>
                  <Text style={styles.modalTitle}>{selectedBook.title}</Text>
                  <TouchableOpacity onPress={() => setSelectedBook(null)}>
                    <Ionicons name="close" size={22} color={Colors.textSecondary} />
                  </TouchableOpacity>
                </View>
                <Text style={styles.meta}>by {selectedBook.author} • {selectedBook.genre}</Text>
                <Text style={[styles.meta, { marginVertical: 8 }]}>{selectedBook.synopsis}</Text>

                <View style={styles.progBtns}>
                  {(['WANT_TO_READ', 'READING', 'COMPLETED'] as ReadingShelf[]).map((sh) => (
                    <TouchableOpacity
                      key={sh}
                      style={styles.smBtn}
                      onPress={() => {
                        void hubService.updateReadingProgress(user, selectedBook.id, { shelf: sh }).then(loadData);
                        Alert.alert('Reading List', `Moved to ${sh.replace(/_/g, ' ')}.`);
                      }}
                    >
                      <Text style={styles.smBtnTxt}>{sh.replace(/_/g, ' ')}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={styles.secTitle}>
                  {editingReviewId ? 'Edit Your Review' : 'Write a Review & Rating'}
                </Text>
                <View style={{ flexDirection: 'row', gap: 6, marginBottom: 6 }}>
                  {[1, 2, 3, 4, 5].map((s) => (
                    <TouchableOpacity key={s} onPress={() => setRating(s)}>
                      <Ionicons name={s <= rating ? 'star' : 'star-outline'} size={24} color={Colors.star} />
                    </TouchableOpacity>
                  ))}
                </View>
                <TextInput
                  style={styles.reviewInput}
                  value={commentText}
                  onChangeText={setCommentText}
                  placeholder="Share your review..."
                  multiline
                />
                <TouchableOpacity style={styles.postBtn} onPress={handleSaveReview}>
                  <Text style={{ color: '#fff', fontWeight: '700' }}>
                    {editingReviewId ? 'Update Review' : 'Publish Review'}
                  </Text>
                </TouchableOpacity>

                <Text style={styles.secTitle}>Reviews</Text>
                {reviews
                  .filter((r) => r.bookId === selectedBook.id)
                  .map((r) => {
                    const liked = r.likedByIds.includes(user.id);
                    const isMine = r.reviewerId === user.id || user.role === 'ADMIN';
                    return (
                      <View key={r.id} style={styles.revBox}>
                        <View style={styles.rowBetween}>
                          <Text style={styles.revAuthor}>{r.reviewerName} ({r.reviewerHandle})</Text>
                          <Text style={{ color: Colors.star }}>{'★'.repeat(r.rating)}</Text>
                        </View>
                        <Text style={styles.revComment}>{r.comment}</Text>
                        <View style={styles.revFoot}>
                          <TouchableOpacity
                            style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
                            onPress={() => void hubService.toggleReviewLike(user, r.id).then(loadData)}
                          >
                            <Ionicons name={liked ? 'heart' : 'heart-outline'} size={15} color={liked ? Colors.pink : Colors.textSecondary} />
                            <Text style={styles.meta}>{r.likesCount}</Text>
                          </TouchableOpacity>
                          {isMine ? (
                            <TouchableOpacity
                              onPress={() => {
                                setEditingReviewId(r.id);
                                setRating(r.rating);
                                setCommentText(r.comment);
                              }}
                            >
                              <Text style={{ fontSize: 12, fontWeight: '700', color: Colors.violet }}>Edit</Text>
                            </TouchableOpacity>
                          ) : null}
                        </View>
                      </View>
                    );
                  })}
              </ScrollView>
            ) : null}
          </View>
        </View>
      </Modal>

      {/* Reel Comments Modal */}
      <Modal visible={Boolean(activeReel)} transparent animationType="slide" onRequestClose={() => setCommentReelId(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.rowBetween}>
              <Text style={styles.modalTitle}>Comments ({activeReel?.comments.length ?? 0})</Text>
              <TouchableOpacity onPress={() => setCommentReelId(null)}>
                <Ionicons name="close" size={22} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 220, marginVertical: 10 }}>
              {(activeReel?.comments ?? []).map((c) => (
                <View key={c.id} style={styles.revBox}>
                  <Text style={styles.revAuthor}>{c.authorName} • {c.createdAt}</Text>
                  <Text style={styles.revComment}>{c.text}</Text>
                </View>
              ))}
            </ScrollView>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput
                style={[styles.searchInput, { flex: 1, marginBottom: 0 }]}
                value={reelCommentInput}
                onChangeText={setReelCommentInput}
                placeholder="Write a comment..."
              />
              <TouchableOpacity
                style={[styles.postBtn, { marginTop: 0, paddingHorizontal: 16 }]}
                onPress={async () => {
                  if (!activeReel) return;
                  try {
                    await hubService.addReelComment(user, activeReel.id, reelCommentInput);
                    setReelCommentInput('');
                    await loadData();
                  } catch (err) {
                    Alert.alert('Error', (err as Error).message);
                  }
                }}
              >
                <Text style={{ color: '#fff', fontWeight: '700' }}>Send</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  tabBar: { flexDirection: 'row', margin: Spacing.lg, marginBottom: Spacing.sm, backgroundColor: Colors.surface, borderRadius: Radius.sm, padding: 4, borderWidth: 1, borderColor: Colors.border },
  tabBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 6 },
  tabActive: { backgroundColor: Colors.violet },
  tabTxt: { fontSize: 11, fontWeight: '700', color: Colors.textSecondary },
  tabTxtActive: { color: '#fff' },
  content: { padding: Spacing.lg, paddingTop: Spacing.xs, paddingBottom: Spacing.xxl },
  reelCard: { borderRadius: Radius.lg, padding: Spacing.lg, marginBottom: Spacing.md },
  reelTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  reelBook: { color: '#fff', fontSize: 12, fontWeight: '700', backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: Radius.full },
  reelTimer: { color: '#fff', fontSize: 11 },
  reelHook: { color: '#fff', fontSize: 18, fontWeight: '800', marginBottom: 6 },
  reelCaption: { color: 'rgba(255,255,255,0.9)', fontSize: 13, marginBottom: 12 },
  reelTrack: { height: 4, backgroundColor: 'rgba(255,255,255,0.25)', borderRadius: 2, marginBottom: 12 },
  reelFill: { height: 4, backgroundColor: '#F472B6' },
  reelFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  reelCreator: { color: '#fff', fontWeight: '700', fontSize: 13 },
  followPill: { backgroundColor: '#fff', paddingHorizontal: 12, paddingVertical: 5, borderRadius: Radius.full },
  followPillText: { fontSize: 11, fontWeight: '700', color: Colors.textPrimary },
  reelActions: { flexDirection: 'row', gap: 18, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.2)', paddingTop: 8 },
  reelActBtn: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  reelActTxt: { color: '#fff', fontSize: 12, fontWeight: '700' },
  searchInput: { borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.sm, paddingHorizontal: Spacing.md, paddingVertical: 9, backgroundColor: Colors.surface, marginBottom: Spacing.md },
  secTitle: { fontSize: 15, fontWeight: '800', color: Colors.textPrimary, marginVertical: Spacing.sm },
  recCard: { width: 165, backgroundColor: Colors.surface, borderRadius: Radius.md, padding: Spacing.sm, marginRight: Spacing.sm, borderWidth: 1, borderColor: Colors.border },
  recCover: { height: 95, borderRadius: Radius.sm, padding: Spacing.sm, justifyContent: 'space-between', marginBottom: 6 },
  recGenre: { fontSize: 10, color: 'rgba(255,255,255,0.85)', fontWeight: '700' },
  recTitle: { fontSize: 13, color: '#fff', fontWeight: '800' },
  recReason: { fontSize: 11, color: Colors.violet, fontWeight: '600', minHeight: 28 },
  recRate: { fontSize: 11, color: Colors.textSecondary, marginTop: 2 },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.md, padding: Spacing.md, marginBottom: Spacing.sm, borderWidth: 1, borderColor: Colors.border },
  bookTitle: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
  meta: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pct: { fontSize: 15, fontWeight: '800', color: Colors.violet },
  progTrack: { height: 7, backgroundColor: Colors.neutralSoft, borderRadius: Radius.full, overflow: 'hidden', marginTop: 8 },
  progFill: { height: 7, backgroundColor: Colors.violet },
  progBtns: { flexDirection: 'row', gap: 8, marginTop: 10 },
  smBtn: { flex: 1, backgroundColor: Colors.violetSoft, paddingVertical: 7, borderRadius: Radius.sm, alignItems: 'center' },
  smBtnTxt: { fontSize: 11, fontWeight: '700', color: Colors.violet },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: Radius.full, backgroundColor: Colors.neutralSoft },
  chipActive: { backgroundColor: Colors.violet },
  chipTxt: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary },
  chipTxtActive: { color: '#fff' },
  followBtn: { backgroundColor: Colors.violet, paddingHorizontal: 12, paddingVertical: 7, borderRadius: Radius.full },
  followTxt: { color: '#fff', fontSize: 12, fontWeight: '700' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: Colors.surface, borderTopLeftRadius: Radius.lg, borderTopRightRadius: Radius.lg, padding: Spacing.xl, maxHeight: '85%' },
  modalTitle: { fontSize: 18, fontWeight: '800', color: Colors.textPrimary, flex: 1 },
  reviewInput: { borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.sm, padding: Spacing.md, minHeight: 64, backgroundColor: Colors.surfaceMuted },
  postBtn: { backgroundColor: Colors.violet, paddingVertical: 11, borderRadius: Radius.sm, alignItems: 'center', marginTop: 8 },
  revBox: { backgroundColor: Colors.surfaceMuted, padding: Spacing.sm, borderRadius: Radius.sm, marginBottom: 8 },
  revAuthor: { fontSize: 12, fontWeight: '700', color: Colors.textPrimary },
  revComment: { fontSize: 13, color: Colors.textSecondary, marginTop: 3 },
  revFoot: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
});
