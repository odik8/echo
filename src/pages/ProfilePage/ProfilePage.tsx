import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import ProfilePanel from '@/features/profile/ProfilePanel'
import { useProfile } from '@/entities/profile'
import { Feedback, Loading, Missing } from '@/shared/ui'
const ProfilePage = () => {
  const { userId = '' } = useParams()
  const profile = useProfile(userId)

  if (profile.isPending) return <Loading />
  if (profile.isError) return <Feedback retry={profile.refetch} />
  if (!profile.data) return <Missing />

  return (
    <main className="sheet">
      <Link to="/chats" className="row">
        <ArrowLeft size={17} />К чатам
      </Link>
      <ProfilePanel profile={profile.data} />
    </main>
  )
}
export default ProfilePage
