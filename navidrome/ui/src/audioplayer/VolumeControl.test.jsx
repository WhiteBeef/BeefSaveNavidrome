import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { VolumeControl } from './VolumeControl'

const mockDispatch = vi.hoisted(() => vi.fn())

vi.mock('react-redux', () => ({
  useDispatch: () => mockDispatch,
}))

vi.mock('react-admin', () => ({
  useTranslate: () => (key) => key,
}))

describe('VolumeControl', () => {
  let audioInstance

  beforeEach(() => {
    audioInstance = { volume: 0.25 }
    mockDispatch.mockClear()
  })

  const renderControl = (volume = 0.5, audio = audioInstance) =>
    render(<VolumeControl audioInstance={audio} volume={volume} />)

  it('changes stored volume before audio is initialized', () => {
    renderControl(0.5, null)
    const button = screen.getByRole('button', { name: 'player.volumeText' })

    expect(button).toBeEnabled()
    fireEvent.wheel(button, { deltaY: -100 })

    expect(mockDispatch).toHaveBeenCalledWith({
      type: 'PLAYER_SET_VOLUME',
      data: { volume: 0.55 },
    })
  })

  it('increases volume when scrolling up over the icon', () => {
    renderControl()

    const notPrevented = fireEvent.wheel(
      screen.getByRole('button', { name: 'player.volumeText' }),
      { deltaY: -100 },
    )

    expect(notPrevented).toBe(false)
    expect(audioInstance.volume).toBeCloseTo(0.55 ** 2)
  })

  it('decreases volume when scrolling down over the slider', () => {
    renderControl()

    fireEvent.wheel(screen.getByRole('slider', { hidden: true }), {
      deltaY: 100,
    })

    expect(audioInstance.volume).toBeCloseTo(0.45 ** 2)
  })

  it('applies consecutive wheel events to the latest volume', () => {
    renderControl()
    const button = screen.getByRole('button', { name: 'player.volumeText' })

    fireEvent.wheel(button, { deltaY: -100 })
    fireEvent.wheel(button, { deltaY: -100 })

    expect(audioInstance.volume).toBeCloseTo(0.6 ** 2)
  })

  it('clamps volume to the valid range', () => {
    const { rerender } = renderControl(0.99)
    const button = screen.getByRole('button', { name: 'player.volumeText' })

    fireEvent.wheel(button, { deltaY: -100 })
    expect(audioInstance.volume).toBe(1)

    rerender(<VolumeControl audioInstance={audioInstance} volume={0.01} />)
    fireEvent.wheel(button, { deltaY: 100 })
    expect(audioInstance.volume).toBe(0)
  })
})
