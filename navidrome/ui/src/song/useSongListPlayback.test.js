import { act, renderHook } from '@testing-library/react-hooks'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useDispatch, useSelector } from 'react-redux'
import { useSongListPlayback } from './useSongListPlayback'
import { PLAYER_PLAY_TRACKS } from '../actions'

vi.mock('react-redux', () => ({
  useDispatch: vi.fn(),
  useSelector: vi.fn(),
}))

const tracks = {
  s1: { id: 's1', title: 'Song 1' },
  s2: { id: 's2', title: 'Song 2' },
  s3: { id: 's3', title: 'Song 3' },
  s4: { id: 's4', title: 'Song 4' },
}

const pageQueue = (ids) =>
  ids.map((trackId) => ({ trackId, uuid: `uuid-${trackId}` }))

describe('useSongListPlayback', () => {
  let dispatch
  let player
  let setPage
  let listProps

  beforeEach(() => {
    dispatch = vi.fn()
    setPage = vi.fn()
    player = { queue: pageQueue(['s1', 's2']), queueEnd: null }
    useDispatch.mockReturnValue(dispatch)
    useSelector.mockImplementation((selector) => selector({ player }))
    listProps = {
      data: { s1: tracks.s1, s2: tracks.s2 },
      ids: ['s1', 's2'],
      loading: false,
      page: 1,
      perPage: 2,
      total: 4,
      setPage,
    }
  })

  afterEach(() => vi.restoreAllMocks())

  it('plays the whole page starting with the selected track', () => {
    const { result } = renderHook(() => useSongListPlayback(listProps))

    act(() => result.current('s2'))

    expect(dispatch).toHaveBeenCalledTimes(1)
    const action = dispatch.mock.calls[0][0]
    expect(action.type).toBe(PLAYER_PLAY_TRACKS)
    expect(action.id).toBe('s2')
    expect(Object.keys(action.data)).toEqual(['s1', 's2'])
  })

  it('opens the next page and plays its first track after the queue ends', () => {
    const { rerender } = renderHook((props) => useSongListPlayback(props), {
      initialProps: listProps,
    })

    act(() => {
      player = {
        ...player,
        queueEnd: { trackId: 's2', uuid: 'uuid-s2', ended: true },
      }
      rerender(listProps)
    })

    expect(setPage).toHaveBeenCalledWith(2)
    expect(dispatch).not.toHaveBeenCalled()

    act(() => rerender({ ...listProps, page: 2, loading: true }))
    expect(dispatch).not.toHaveBeenCalled()

    act(() =>
      rerender({
        ...listProps,
        data: { s3: tracks.s3, s4: tracks.s4 },
        ids: ['s3', 's4'],
        page: 2,
      }),
    )

    expect(dispatch).toHaveBeenCalledTimes(1)
    const action = dispatch.mock.calls[0][0]
    expect(action.type).toBe(PLAYER_PLAY_TRACKS)
    expect(action.id).toBe('s3')
    expect(Object.keys(action.data)).toEqual(['s3', 's4'])
  })

  it('does not open another page after the last page', () => {
    const props = { ...listProps, total: 2 }
    const { rerender } = renderHook((value) => useSongListPlayback(value), {
      initialProps: props,
    })

    act(() => {
      player = { ...player, queueEnd: { trackId: 's2', ended: true } }
      rerender(props)
    })

    expect(setPage).not.toHaveBeenCalled()
  })

  it('does not paginate a queue that did not come from the current page', () => {
    player.queue = pageQueue(['s4'])
    const { rerender } = renderHook((props) => useSongListPlayback(props), {
      initialProps: listProps,
    })

    act(() => {
      player = { ...player, queueEnd: { trackId: 's4', ended: true } }
      rerender(listProps)
    })

    expect(setPage).not.toHaveBeenCalled()
  })

  it('continues to the next page in repeat mode', () => {
    player.mode = 'orderLoop'
    const { rerender } = renderHook((props) => useSongListPlayback(props), {
      initialProps: listProps,
    })

    act(() => {
      player = { ...player, queueEnd: { trackId: 's2', ended: true } }
      rerender(listProps)
    })

    expect(setPage).toHaveBeenCalledWith(2)
  })

  it('opens a random page and plays a random track in shuffle mode', () => {
    player.mode = 'shufflePlay'
    vi.spyOn(Math, 'random')
      .mockReturnValueOnce(0)
      .mockReturnValueOnce(0.99)
    const { rerender } = renderHook((props) => useSongListPlayback(props), {
      initialProps: listProps,
    })

    act(() => {
      player = { ...player, queueEnd: { trackId: 's2', ended: true } }
      rerender(listProps)
    })

    expect(setPage).toHaveBeenCalledWith(2)

    act(() =>
      rerender({
        ...listProps,
        data: { s3: tracks.s3, s4: tracks.s4 },
        ids: ['s3', 's4'],
        page: 2,
      }),
    )

    const action = dispatch.mock.calls[0][0]
    expect(action.type).toBe(PLAYER_PLAY_TRACKS)
    expect(action.id).toBe('s4')
  })

  it('leaves singleLoop mode unchanged', () => {
    player.mode = 'singleLoop'
    const { rerender } = renderHook((props) => useSongListPlayback(props), {
      initialProps: listProps,
    })

    act(() => {
      player = { ...player, queueEnd: { trackId: 's2', ended: true } }
      rerender(listProps)
    })

    expect(setPage).not.toHaveBeenCalled()
  })

  it('ignores a queue end that happened before the list was opened', () => {
    player.queueEnd = { trackId: 's2', ended: true }

    renderHook(() => useSongListPlayback(listProps))

    expect(setPage).not.toHaveBeenCalled()
  })
})
