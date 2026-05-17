import { renderHook, act } from '@testing-library/react-hooks'
import { DraggedTo } from '../../../../design/lib/dnd'
import {
  DOC_DRAG_TRANSFER_DATA_JSON,
  FOLDER_DRAG_TRANSFER_DATA_JSON,
} from '../../../interfaces/resources'
import { useCloudDnd } from './useCloudDnd'
import { moveResource } from '../../../api/teams/resources'
import { useNav } from '../../stores/nav'
import { usePage } from '../../stores/pageStore'
import { useToast } from '../../../../design/lib/stores/toast'

jest.mock('../../../api/teams/resources', () => ({
  moveResource: jest.fn(),
}))

jest.mock('../../stores/nav', () => ({
  useNav: jest.fn(),
}))

jest.mock('../../stores/pageStore', () => ({
  usePage: jest.fn(),
}))

jest.mock('../../../../design/lib/stores/toast', () => ({
  useToast: jest.fn(),
}))

describe('useCloudDnd', () => {
  const mockedMoveResource = moveResource as jest.Mock
  const mockedUseNav = useNav as jest.Mock
  const mockedUsePage = usePage as jest.Mock
  const mockedUseToast = useToast as jest.Mock

  const pushApiErrorMessage = jest.fn()
  const pushMessage = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()

    mockedUseNav.mockReturnValue({
      updateFoldersMap: jest.fn(),
      updateDocsMap: jest.fn(),
      updateWorkspacesMap: jest.fn(),
      setCurrentPath: jest.fn(),
    } as any)

    mockedUsePage.mockReturnValue({
      pageDoc: null,
      pageFolder: null,
    } as any)

    mockedUseToast.mockReturnValue({
      pushApiErrorMessage,
      pushMessage,
    } as any)
  })

  it('does not call moveResource when a folder is dropped around a doc', async () => {
    const folderData = JSON.stringify({
      id: '22222222-2222-2222-2222-222222222222',
      teamId: 'team-1',
      workspaceId: 'workspace-1',
      name: 'Dragged folder',
      url: '/folder',
    })

    const event = {
      dataTransfer: {
        getData: (type: string) => {
          if (type === DOC_DRAG_TRANSFER_DATA_JSON) {
            return ''
          }

          if (type === FOLDER_DRAG_TRANSFER_DATA_JSON) {
            return folderData
          }

          return ''
        },
      },
    }

    const { result } = renderHook(() => useCloudDnd())

    await act(async () => {
      await result.current.dropInDocOrFolder(
        event,
        {
          type: 'doc',
          resource: {
            id: '11111111-1111-1111-1111-111111111111',
            teamId: 'team-1',
            workspaceId: 'workspace-1',
            title: 'Target doc',
            url: '/doc',
          },
        },
        DraggedTo.beforeItem
      )
    })

    expect(mockedMoveResource).not.toHaveBeenCalled()
    expect(pushApiErrorMessage).not.toHaveBeenCalled()
    expect(pushMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        description: expect.stringContaining(
          'Folders cannot be dropped onto documents'
        ),
      })
    )
  })
})
