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

    if (
      !player.queueEnd ||
      (player.mode && player.mode !== 'order') ||
      page * perPage >= total
    ) {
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

    pendingPageRef.current = {
      page: page + 1,
      previousTrackId: player.queueEnd.trackId,
    }
    setPage(page + 1)
  }, [data, ids, page, perPage, player, setPage, total])

  useEffect(() => {
    const pending = pendingPageRef.current
    if (!pending || page !== pending.page || loading) return

    const pageChanged = !ids.some(
      (id) => (data[id]?.mediaFileId || id) === pending.previousTrackId,
    )
    if (!pageChanged) return

    const firstId = ids.find((id) => !data[id]?.missing)
    pendingPageRef.current = null
    if (firstId) dispatch(playTracks(data, ids, firstId))
  }, [data, dispatch, ids, loading, page])

  return playPage
}
