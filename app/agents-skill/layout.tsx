import Navbar from "@/components/common/Navbar";
import Footer from "@/components/common/Footer";

export default function AgentSkillsLayout({
	children,
}: Readonly<{ children: React.ReactNode }>) {
	return (
		<>
			<Navbar />
			{children}
			<Footer />
		</>
	);
}
