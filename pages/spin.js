export async function getServerSideProps() {
  return {
    redirect: {
      destination: "/jual-akun",
      permanent: false,
    },
  };
}

export default function SpinRedirectPage() {
  return null;
}
