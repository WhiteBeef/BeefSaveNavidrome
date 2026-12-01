import { useCallback, useEffect, useRef } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { playTracks } from '../actions'

export const useSongListPlayback = ({
  data,
  ids,
  loading,
  page,
  perPage,
  total,
  setPage,
}) => {
  const dispatch = useDispatch()
  const player = useSelector((state) => state.player)
  const pendingPageRef = useRef(null)
  const lastQueueEndRef = useRef(player.queueEnd)

  const playPage = useCallback(
    (selectedId) => {
      pendingPageRef.current = null
      dispatch(playTracks(data, ids, selectedId))
    },
    [data, dispatch, ids],
  )

  useEffect(() => {
    if (lastQueueEndRef.current === player.queueEnd) return
    lastQueueEndRef.current = player.queueEnd

    if (!player.queueEnd || player.mode === 'singleLoop') return

    const pageCount = Math.ceil(total / perPage)
    const isShuffle = player.mode === 'shufflePlay'
    if ((isShuffle && pageCount < 2) || (!isShuffle && page >= pageCount)) {
      return
    }

    const pageIds = ids.filter((id) => !data[id]?.missing)
    const isCurrentPageQueue =
      player.queue.length === pageIds.length &&
      player.queue.every(
        (item, index) =>
          item.trackId === (data[pageIds[index]]?.mediaFileId || pageIds[index]),
      )
    if (!isCurrentPageQueue) return

    const nextPage = isShuffle
      ? ((page - 1 + Math.floor(Math.random() * (pageCount - 1)) + 1) %
          pageCount) + 1
      : page + 1
    pendingPageRef.current = {
      page: nextPage,
      previousTrackId: player.queueEnd.trackId,
      random: isShuffle,
    }
    setPage(nextPage)
  }, [data, ids, page, perPage, player, setPage, total])

  useEffect(() => {
    const pending = pendingPageRef.current
    if (!pending || page !== pending.page || loading) return

    const pageChanged = !ids.some(
      (id) => (data[id]?.mediaFileId || id) === pending.previousTrackId,
    )
    if (!pageChanged) return

    const playableIds = ids.filter((id) => !data[id]?.missing)
    const selectedId = pending.random
      ? playableIds[Math.floor(Math.random() * playableIds.length)]
      : playableIds[0]
    pendingPageRef.current = null
    if (selectedId) dispatch(playTracks(data, ids, selectedId))
  }, [data, dispatch, ids, loading, page])

  return playPage
}
