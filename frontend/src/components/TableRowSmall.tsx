export function TableRowSmall() {
    return (
        <div
            style={{
                display: 'flex',
                gap: '1rem',
            }}
        >
            <div
                style={{
                    minWidth: '48px',
                    minHeight: '48px',
                    borderRadius: '50%',
                    border: '1px solid black',
                }}
            />
            <div
                style={{
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-around',
                    width: '100%',
                }}
            >
                <div>Description</div>
                <div>Transaction</div>
            </div>
            <div>0.00</div>
        </div>
    );
}
